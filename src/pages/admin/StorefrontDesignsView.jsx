import { useState, useEffect, useCallback } from 'react';
import {
  HiOutlineTemplate,
  HiOutlineCheckCircle,
  HiOutlineExternalLink,
  HiOutlineSparkles,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { getCachedOrFetch } from '../../utils/requestCache';
import { STOREFRONT_TEMPLATES, getStorefrontTemplateMeta } from '../../config/storefrontTemplates';
import ModuleHeader from '../../components/common/ModuleHeader';
import { VITE_FRONT_URL } from '../../config/env';

const StorefrontDesignsView = () => {
  const [selectedFrontend, setSelectedFrontend] = useState('frontend-a');
  const [loading, setLoading] = useState(true);
  const [activatingKey, setActivatingKey] = useState('');

  const storefrontBaseUrl = (VITE_FRONT_URL || 'http://localhost:5173').replace(/\/+$/, '');

  const fetchCurrentDesign = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getCachedOrFetch(
        'settings:main',
        async () => {
          const res = await api.get('/settings');
          return res?.data?.data || res?.data || {};
        },
        300_000
      );
      if (data?.selectedFrontend) {
        setSelectedFrontend(data.selectedFrontend);
      }
    } catch (err) {
      console.error('Failed to load storefront design settings:', err);
      toast.error('Failed to load storefront design settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentDesign();
  }, [fetchCurrentDesign]);

  const handleActivateDesign = async (tpl) => {
    if (activatingKey || selectedFrontend === tpl.key) return;
    setActivatingKey(tpl.key);
    try {
      await api.put('/settings', { selectedFrontend: tpl.key });
      setSelectedFrontend(tpl.key);
      toast.success(`Storefront switched to ${tpl.name}`);
    } catch (err) {
      console.error('Failed to switch storefront design:', err);
      toast.error(err?.response?.data?.message || 'Failed to update storefront design');
    } finally {
      setActivatingKey('');
    }
  };

  const activeMeta = getStorefrontTemplateMeta(selectedFrontend);

  return (
    <div className="space-y-5 animate-fadeIn">
      <ModuleHeader
        title="Storefront Designs"
        subtitle="Select your live storefront layout and preview any design in one click."
        icon={HiOutlineTemplate}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live: {activeMeta.name}
            </span>
            <a
              href={storefrontBaseUrl}
              target="_blank"
              rel="noreferrer"
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-xs hover:brightness-95 transition-all"
            >
              <HiOutlineExternalLink className="w-4 h-4" />
              <span>View Storefront</span>
            </a>
          </div>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-72 rounded-2xl border border-stone-200/80 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {STOREFRONT_TEMPLATES.map((tpl) => {
            const isActive = selectedFrontend === tpl.key;
            const isActivating = activatingKey === tpl.key;
            const isDarkPreview = tpl.key === 'frontend-b';

            return (
              <div
                key={tpl.key}
                className={`group rounded-2xl border bg-white overflow-hidden transition-all duration-200 flex flex-col ${
                  isActive
                    ? 'border-[var(--theme-primary,#8b6f4e)] ring-2 ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] shadow-md'
                    : 'border-stone-200/90 hover:border-stone-300 shadow-xs hover:shadow-md'
                }`}
              >
                {/* Visual Mini Storefront Mockup */}
                <div
                  className="relative h-44 p-5 flex flex-col justify-between overflow-hidden border-b border-stone-200/70"
                  style={{ backgroundColor: tpl.previewBg }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] font-semibold ${
                        isDarkPreview
                          ? 'bg-white/10 text-stone-200 border border-white/15'
                          : 'bg-white/90 text-stone-700 border border-stone-200/80'
                      }`}
                    >
                      {tpl.key}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow-xs">
                        <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                        Live on Storefront
                      </span>
                    )}
                  </div>

                  {/* Abstract Storefront Wireframe */}
                  <div
                    className={`rounded-xl border p-3.5 space-y-2.5 backdrop-blur-xs ${
                      isDarkPreview
                        ? 'bg-white/5 border-white/10'
                        : 'bg-white/85 border-stone-200/80 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: tpl.previewAccent }}
                        />
                        <div
                          className={`h-2 w-20 rounded-full ${
                            isDarkPreview ? 'bg-white/30' : 'bg-stone-300'
                          }`}
                        />
                      </div>
                      <div className="flex gap-1.5">
                        <div
                          className={`h-1.5 w-8 rounded-full ${
                            isDarkPreview ? 'bg-white/20' : 'bg-stone-200'
                          }`}
                        />
                        <div
                          className={`h-1.5 w-8 rounded-full ${
                            isDarkPreview ? 'bg-white/20' : 'bg-stone-200'
                          }`}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {[0, 1, 2].map((box) => (
                        <div
                          key={box}
                          className={`h-9 rounded-lg border ${
                            isDarkPreview
                              ? 'bg-white/5 border-white/10'
                              : 'bg-stone-50 border-stone-200/70'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Details & One-Click Actions */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-stone-900">{tpl.name}</h3>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500">
                        <HiOutlineSparkles
                          className="w-3.5 h-3.5"
                          style={{ color: 'var(--theme-primary, #8b6f4e)' }}
                        />
                        {tpl.tagline}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={isActive || Boolean(activatingKey)}
                      onClick={() => handleActivateDesign(tpl)}
                      style={
                        isActive
                          ? undefined
                          : { backgroundColor: 'var(--theme-primary, #8b6f4e)' }
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                          : 'text-white shadow-xs hover:brightness-95 cursor-pointer disabled:opacity-60'
                      }`}
                    >
                      <HiOutlineCheckCircle className="w-4 h-4" />
                      <span>
                        {isActivating
                          ? 'Activating...'
                          : isActive
                          ? 'Active on Storefront'
                          : 'Set as Active Design'}
                      </span>
                    </button>

                    <a
                      href={`${storefrontBaseUrl}?previewFrontend=${tpl.key}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:border-stone-300 transition-all"
                    >
                      <HiOutlineExternalLink className="w-4 h-4" />
                      <span>Preview</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StorefrontDesignsView;
