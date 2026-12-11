import { useEffect, useState, useRef } from 'react';
import { HiOutlineTrash, HiOutlinePlus, HiOutlineCheck } from 'react-icons/hi';
import Dropdown from './Dropdown';
import api from '../../api/axios';
import { formatCurrency } from '../../utils/formatters';

const id = (v) => String(v?._id || v || '');
const physical = ['diamondShapeId', 'pieces', 'caratWeight', 'sizeFrom', 'sizeTo'];
const money = (v) => formatCurrency(v, { includeDecimals: true });
const isEmpty = (v) => v === '' || v === null || v === undefined;

export default function SideDiamondEditor({ rows, onChange, masters }) {
  const [rates, setRates] = useState([]);
  const [error, setError] = useState(false);
  const types = masters?.types || [];

  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  const resolveEntityId = (val, listKey) => {
    if (!val) return '';
    const raw = id(val);
    if (/^[a-f\d]{24}$/i.test(raw)) return raw;
    const match = (masters?.[listKey] || []).find(
      (item) => item.name?.toLowerCase() === raw.toLowerCase() || id(item) === raw
    );
    return match ? id(match) : raw;
  };

  const enabled = [...new Set(rows.map((r) => resolveEntityId(r.diamondTypeId, 'types')))].filter(Boolean);
  const enabledKey = enabled.slice().sort().join(',');

  const selectedShapes = [...new Set(rows.map((r) => resolveEntityId(r.diamondShapeId, 'shapes')))].filter(Boolean);
  const shapesKey = selectedShapes.slice().sort().join(',');

  const getMasterRate = (r, ratesList = rates) => {
    if (!ratesList || ratesList.length === 0) return null;
    const rTypeId = resolveEntityId(r.diamondTypeId, 'types');
    const rShapeId = resolveEntityId(r.diamondShapeId, 'shapes');
    const rColorId = resolveEntityId(r.diamondColorId, 'colors');
    const rClarityId = resolveEntityId(r.diamondClarityId, 'clarities');

    const matches = ratesList.filter((m) => {
      const mTypeId = id(m.diamondTypeId);
      const mShapeId = id(m.diamondShapeId);
      const mColorId = id(m.diamondColorId);
      const mClarityId = id(m.diamondClarityId);

      const typeMatch = mTypeId === rTypeId || String(m.diamondTypeId?.name || '').toLowerCase() === String(r.diamondTypeId).toLowerCase();
      const shapeMatch = mShapeId === rShapeId || String(m.diamondShapeId?.name || '').toLowerCase() === String(r.diamondShapeId).toLowerCase();
      const colorMatch = !rColorId || mColorId === rColorId || String(m.diamondColorId?.name || '').toLowerCase() === String(r.diamondColorId).toLowerCase();
      const clarityMatch = !rClarityId || mClarityId === rClarityId || String(m.diamondClarityId?.name || '').toLowerCase() === String(r.diamondClarityId).toLowerCase();

      const hasSizeFilter = Number(r.sizeFrom) > 0 || Number(r.sizeTo) > 0;
      const sizeMatch = hasSizeFilter
        ? Number(m.sizeFrom) === Number(r.sizeFrom) && Number(m.sizeTo) === Number(r.sizeTo)
        : true;

      return (
        typeMatch &&
        shapeMatch &&
        colorMatch &&
        clarityMatch &&
        sizeMatch
      );
    });

    return matches.length >= 1 ? Number(matches[0].priceINR) : null;
  };

  const autoFillRow = (r, ratesList = rates) => {
    if (!r.diamondShapeId || !ratesList || ratesList.length === 0) return r;

    const rTypeId = resolveEntityId(r.diamondTypeId, 'types');
    const rShapeId = resolveEntityId(r.diamondShapeId, 'shapes');
    const rColorId = resolveEntityId(r.diamondColorId, 'colors');
    const rClarityId = resolveEntityId(r.diamondClarityId, 'clarities');

    // 1. Try to find match with current type, shape, color, clarity
    let matched = ratesList.find((m) => {
      const typeMatch = id(m.diamondTypeId) === rTypeId || String(m.diamondTypeId?.name || '').toLowerCase() === String(r.diamondTypeId).toLowerCase();
      const shapeMatch = id(m.diamondShapeId) === rShapeId || String(m.diamondShapeId?.name || '').toLowerCase() === String(r.diamondShapeId).toLowerCase();
      const colorMatch = !rColorId || id(m.diamondColorId) === rColorId || String(m.diamondColorId?.name || '').toLowerCase() === String(r.diamondColorId).toLowerCase();
      const clarityMatch = !rClarityId || id(m.diamondClarityId) === rClarityId || String(m.diamondClarityId?.name || '').toLowerCase() === String(r.diamondClarityId).toLowerCase();
      return typeMatch && shapeMatch && colorMatch && clarityMatch;
    });

    // 2. Fallback: match by at least type & shape if color or clarity were empty
    if (!matched) {
      matched = ratesList.find((m) => {
        const typeMatch = id(m.diamondTypeId) === rTypeId || String(m.diamondTypeId?.name || '').toLowerCase() === String(r.diamondTypeId).toLowerCase();
        const shapeMatch = id(m.diamondShapeId) === rShapeId || String(m.diamondShapeId?.name || '').toLowerCase() === String(r.diamondShapeId).toLowerCase();
        return typeMatch && shapeMatch;
      });
    }

    if (!matched) return r;

    let updated = { ...r };
    let changed = false;

    if (isEmpty(updated.diamondColorId) && matched.diamondColorId) {
      updated.diamondColorId = id(matched.diamondColorId);
      changed = true;
    }
    if (isEmpty(updated.diamondClarityId) && matched.diamondClarityId) {
      updated.diamondClarityId = id(matched.diamondClarityId);
      changed = true;
    }
    if (isEmpty(updated.sizeFrom) || isEmpty(updated.sizeTo)) {
      if (!isEmpty(matched.sizeFrom)) {
        updated.sizeFrom = matched.sizeFrom;
        changed = true;
      }
      if (!isEmpty(matched.sizeTo)) {
        updated.sizeTo = matched.sizeTo;
        changed = true;
      }
    }

    if (updated.rateSource !== 'manual') {
      const masterPrice = matched.priceINR !== undefined && matched.priceINR !== null ? Number(matched.priceINR) : null;
      if (masterPrice !== null && (isEmpty(updated.priceINR) || Number(updated.priceINR) === 0 || Number(updated.priceINR) !== masterPrice)) {
        updated.priceINR = masterPrice;
        changed = true;
      }
    }

    return changed ? updated : r;
  };


  useEffect(() => {
    if (!enabledKey || !shapesKey) {
      setRates([]);
      return;
    }
    let active = true;
    api
      .get(`/side-diamond-prices/lookup?diamondTypeId=${encodeURIComponent(enabledKey)}&diamondShapeId=${encodeURIComponent(shapesKey)}`)
      .then(({ data }) => {
        if (!active) return;
        const items = data?.data?.items || data?.data || [];
        setRates(items);

        if (Array.isArray(items) && items.length > 0) {
          const currentRows = rowsRef.current || [];
          let anyChanged = false;
          const filled = currentRows.map((r) => {
            let nextR = autoFillRow(r, items);
            if (nextR.rateSource !== 'manual') {
              const masterRate = getMasterRate(nextR, items);
              if (masterRate !== null && Number(nextR.priceINR) !== Number(masterRate)) {
                nextR = { ...nextR, priceINR: masterRate };
              }
            }
            if (nextR !== r) anyChanged = true;
            return nextR;
          });
          if (anyChanged) {
            onChange(filled);
          }
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [enabledKey, shapesKey]);

  const blank = (type) => ({
    diamondTypeId: type,
    diamondShapeId: '',
    diamondColorId: '',
    diamondClarityId: '',
    pieces: '',
    caratWeight: '',
    sizeFrom: '',
    sizeTo: '',
    priceINR: '',
    rateSource: 'master',
  });

  const toggle = (type) => {
    if (enabled.includes(type)) {
      return onChange(rows.filter((r) => resolveEntityId(r.diamondTypeId, 'types') !== type && id(r.diamondTypeId) !== type));
    }
    const source = rows.filter((r) => resolveEntityId(r.diamondTypeId, 'types') === enabled[0] || id(r.diamondTypeId) === enabled[0]);
    onChange([
      ...rows,
      ...(source.length
        ? source.map((item) => {
            const r = { ...item };
            delete r._id;
            let nextR = { ...r, diamondTypeId: type, rateSource: 'master' };
            nextR = autoFillRow(nextR, rates);
            const masterRate = getMasterRate(nextR, rates);
            return {
              ...nextR,
              priceINR: masterRate !== null ? masterRate : (nextR.priceINR || ''),
            };
          })
        : [blank(type)]),
    ]);
  };

  const addRow = () => {
    const copies = enabled.map((type) => {
      const previous = rows.filter((row) => (resolveEntityId(row.diamondTypeId, 'types') || id(row.diamondTypeId)) === type).at(-1);
      let next = blank(type);
      if (previous) {
        [...physical, 'diamondColorId', 'diamondClarityId'].forEach((field) => {
          next[field] = previous[field] ?? '';
        });
      }
      next = autoFillRow(next, rates);
      const masterRate = getMasterRate(next, rates);
      return {
        ...next,
        priceINR: masterRate !== null ? masterRate : '',
        rateSource: 'master',
      };
    });
    onChange([...rows, ...copies]);
  };

  const positionOf = (index) => {
    const curType = resolveEntityId(rows[index].diamondTypeId, 'types') || id(rows[index].diamondTypeId);
    return rows.slice(0, index).filter((r) => (resolveEntityId(r.diamondTypeId, 'types') || id(r.diamondTypeId)) === curType).length;
  };

  const resetToMaster = (index) => {
    const updated = rows.map((r, i) => {
      if (i !== index) return r;
      const masterRate = getMasterRate(r, rates);
      return {
        ...r,
        rateSource: 'master',
        priceINR: masterRate !== null ? masterRate : 0,
      };
    });
    onChange(updated);
  };

  const update = (index, key, value) => {
    const position = positionOf(index);
    const offsets = {};
    const curType = resolveEntityId(rows[index].diamondTypeId, 'types') || id(rows[index].diamondTypeId);
    const updated = rows.map((r, i) => {
      const type = resolveEntityId(r.diamondTypeId, 'types') || id(r.diamondTypeId);
      const ordinal = offsets[type] || 0;
      offsets[type] = ordinal + 1;
      if (i !== index && !(physical.includes(key) && type !== curType && ordinal === position)) return r;

      let nextR = {
        ...r,
        [key]: value,
      };

      if (key === 'priceINR') {
        if (value === '0' || value === 0) {
          const masterRate = getMasterRate(nextR, rates);
          nextR.rateSource = 'master';
          nextR.priceINR = masterRate !== null ? masterRate : 0;
        } else {
          nextR.rateSource = 'manual';
          nextR.priceINR = value;
        }
      }

      if (['diamondShapeId', 'diamondColorId', 'diamondClarityId', 'sizeFrom', 'sizeTo'].includes(key) && rates.length > 0) {
        nextR = autoFillRow(nextR, rates);
        if (nextR.rateSource !== 'manual') {
          const masterRate = getMasterRate(nextR, rates);
          if (masterRate !== null) {
            nextR.priceINR = masterRate;
          }
        }
      }

      return nextR;
    });

    onChange(updated);
  };


  const remove = (index) => {
    const position = positionOf(index);
    const offsets = {};
    onChange(
      rows.filter((r) => {
        const type = resolveEntityId(r.diamondTypeId, 'types') || id(r.diamondTypeId);
        const ordinal = offsets[type] || 0;
        offsets[type] = ordinal + 1;
        return ordinal !== position;
      })
    );
  };

  const rateFor = (r) => {
    if (r.rateSource === 'manual') {
      if (r.priceINR === '' || r.priceINR === null || r.priceINR === undefined) return 0;
      return Number(r.priceINR);
    }
    if (r.priceINR !== '' && r.priceINR !== null && r.priceINR !== undefined && Number(r.priceINR) > 0) {
      return Number(r.priceINR);
    }
    return getMasterRate(r, rates);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-stone-200/80 bg-stone-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
            Side Diamonds
          </span>
          <p className="text-[11px] text-stone-500 mt-0.5">
            Toggle one or both diamond types below to add accent rows.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {types.map((t) => {
            const isActive = enabled.includes(id(t));
            return (
              <button
                type="button"
                key={id(t)}
                aria-pressed={isActive}
                onClick={() => toggle(id(t))}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#8b6f4e] border-[#8b6f4e] text-white shadow-2xs'
                    : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                    isActive
                      ? 'bg-white/20 border-white/40 text-white'
                      : 'bg-stone-50 border-stone-300 text-transparent'
                  }`}
                >
                  <HiOutlineCheck className="w-3 h-3 stroke-[2.5]" />
                </span>
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="text-xs text-amber-700 bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2">
          Master preview unavailable. Compute Variants will validate rates on the server.
        </p>
      )}

      {enabled.length === 0 ? (
        <div className="py-5 px-4 text-center rounded-xl border border-dashed border-stone-200 bg-stone-50/50 text-xs text-stone-400">
          Select a diamond type above to start adding side diamond rows.
        </div>
      ) : (
        <div className="space-y-3.5">
          {enabled.map((type) => {
            const typeRows = rows.filter(
              (r) => resolveEntityId(r.diamondTypeId, 'types') === type || id(r.diamondTypeId) === type
            );
            const totalPieces = typeRows.reduce((sum, r) => sum + (parseInt(r.pieces, 10) || 0), 0);
            const totalCarats = typeRows.reduce((sum, r) => sum + (parseFloat(r.caratWeight) || 0), 0);
            const totalPrice = typeRows.reduce((sum, r) => {
              const rate = rateFor(r);
              return sum + (rate !== null ? rate * (parseFloat(r.caratWeight) || 0) : 0);
            }, 0);

            return (
              <div key={type} className="rounded-xl border border-[#e3d9ca] bg-white overflow-hidden shadow-2xs">
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#faf7f2] border-b border-[#ede4d7]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#8b6f4e]" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                      {types.find((t) => id(t) === type)?.name || 'Diamond type'}
                    </h4>
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-white border border-[#e3d9ca] text-stone-600">
                      {typeRows.length} {typeRows.length === 1 ? 'row' : 'rows'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#8b6f4e] hover:bg-[#765b3d] active:scale-95 transition-all shadow-2xs cursor-pointer"
                    onClick={addRow}
                  >
                    <HiOutlinePlus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Add Row</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-stone-50/40 border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      <tr>
                        {[
                          'Shape',
                          'Color',
                          'Clarity',
                          'Pieces',
                          'Carat (ct)',
                          'Rate/Ct',
                          'Total price',
                          '',
                        ].map((label, i) => (
                          <th key={i} className="py-2 px-2.5 font-bold">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {rows.map((r, index) => {
                        if (resolveEntityId(r.diamondTypeId, 'types') !== type && id(r.diamondTypeId) !== type) return null;
                        const rate = rateFor(r);
                        return (
                          <tr key={r._id || index} className="hover:bg-stone-50/40 transition-colors">
                            {[
                              ['diamondShapeId', 'shapes'],
                              ['diamondColorId', 'colors'],
                              ['diamondClarityId', 'clarities'],
                            ].map(([field, list]) => (
                              <td key={field} className="p-2 min-w-32">
                                <Dropdown
                                  size="sm"
                                  openDownward
                                  portal
                                  animate={false}
                                  value={id(r[field])}
                                  options={(masters?.[list] || []).map((item) => ({
                                    value: id(item),
                                    label: item.name,
                                  }))}
                                  onChange={(value) => update(index, field, value)}
                                />
                              </td>
                            ))}
                            {/* Pieces */}
                            <td className="p-2">
                              <input
                                aria-label="pieces"
                                placeholder="Pieces"
                                type="number"
                                min="0"
                                step="1"
                                value={r.pieces ?? ''}
                                onChange={(e) => update(index, 'pieces', e.target.value)}
                                className="w-24 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#8b6f4e]"
                              />
                            </td>
                            {/* Carat (ct) */}
                            <td className="p-2">
                              <input
                                aria-label="caratWeight"
                                placeholder="Carat"
                                type="number"
                                min="0"
                                step="any"
                                value={r.caratWeight ?? ''}
                                onChange={(e) => update(index, 'caratWeight', e.target.value)}
                                className="w-24 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#8b6f4e]"
                              />
                            </td>
                            {/* Rate/Ct */}
                            <td className="p-2">
                              <div className="flex items-center gap-1.5">
                                <input
                                  aria-label="priceINR"
                                  placeholder={rate !== null ? String(rate) : 'Rate/Ct'}
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={
                                    r.rateSource === 'manual'
                                      ? (r.priceINR ?? '')
                                      : (r.priceINR !== '' && r.priceINR !== null && r.priceINR !== undefined && Number(r.priceINR) > 0
                                          ? r.priceINR
                                          : (rate !== null ? rate : ''))
                                  }
                                  onChange={(e) => update(index, 'priceINR', e.target.value)}
                                  className={`w-24 rounded-lg border px-2.5 py-1.5 text-xs transition-colors focus:outline-none ${
                                    r.rateSource === 'manual'
                                      ? 'border-amber-400 bg-amber-50/40 text-stone-900 font-medium focus:border-amber-500'
                                      : 'border-stone-200 bg-white text-stone-900 focus:border-[#8b6f4e]'
                                  }`}
                                />
                                {r.rateSource === 'manual' && (
                                  <button
                                    type="button"
                                    onClick={() => resetToMaster(index)}
                                    title="Reset to live master rate"
                                    className="text-[10px] text-amber-700 hover:text-amber-900 underline font-medium cursor-pointer whitespace-nowrap"
                                  >
                                    Reset
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="p-2 whitespace-nowrap">
                              {rate === null ? (
                                <span className="text-amber-600 font-medium">Master rate missing</span>
                              ) : (
                                <>
                                  <span className="font-semibold text-stone-900">
                                    {money(rate * Number(r.caratWeight || 0))}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <small className="block text-stone-500 font-medium">{money(rate)} / ct</small>
                                    {r.rateSource === 'manual' && (
                                      <span className="rounded bg-amber-100 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-800">
                                        Custom
                                      </span>
                                    )}
                                  </div>
                                </>
                              )}
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                aria-label="Delete row"
                                title="Delete row"
                                onClick={() => remove(index)}
                                className="w-7 h-7 rounded-lg text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 transition-colors cursor-pointer inline-flex items-center justify-center shadow-2xs"
                              >
                                <HiOutlineTrash className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    {typeRows.length > 0 && (
                      <tfoot className="border-t border-stone-200 bg-[#faf8f5]/90">
                        <tr className="text-xs">
                          <td colSpan={3} className="p-2.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                              TOTAL SIDE DIAMONDS
                            </span>
                          </td>
                          <td className="p-2.5 font-bold text-stone-900 whitespace-nowrap">
                            {totalPieces} Pcs
                          </td>
                          <td className="p-2.5 font-bold text-stone-900 whitespace-nowrap">
                            {totalCarats.toFixed(3)} ct
                          </td>
                          <td className="p-2.5 text-stone-400 font-medium whitespace-nowrap">
                            —
                          </td>
                          <td className="p-2.5 font-bold text-[#8b6f4e] whitespace-nowrap">
                            {money(totalPrice)}
                          </td>
                          <td className="p-2.5" />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
