import PropTypes from 'prop-types';

/**
 * Universal Serial Number (SR NO) table cell component for admin portal.
 * Standardizes `(currentPage - 1) * pageSize + index + 1` across all data tables.
 *
 * Usage:
 *   <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} />
 *   or:
 *   <SrNoCell currentPage={currentPage} pageSize={pageSize} index={idx} />
 */
export function SrNoBadge({ value = 1, className = '' }) {
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-md bg-stone-100/80 text-[11px] font-mono font-semibold text-stone-500 ${className}`}
    >
      {String(value ?? 1).padStart(2, '0')}
    </span>
  );
}

export default function TableSrNo({
  currentPage = 1,
  pageSize = 10,
  index = 0,
  className = 'py-2.5 px-2 text-center whitespace-nowrap',
  badgeClassName = '',
}) {
  const srNo = (Number(currentPage) - 1) * Number(pageSize) + Number(index) + 1;
  return (
    <td className={className}>
      <SrNoBadge value={srNo} className={badgeClassName} />
    </td>
  );
}

export const SrNoCell = TableSrNo;

/**
 * Pure calculation function for serial number.
 */
export function getSrNo(currentPage = 1, pageSize = 10, index = 0) {
  return (Number(currentPage) - 1) * Number(pageSize) + Number(index) + 1;
}

/**
 * Standard table header for SR NO column.
 */
export function TableSrNoHeader({
  className = 'py-2.5 px-2 text-center whitespace-nowrap text-stone-500 font-bold',
  label = 'SR NO',
}) {
  return <th className={className}>{label}</th>;
}

SrNoBadge.propTypes = {
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  className: PropTypes.string,
};

TableSrNo.propTypes = {
  currentPage: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  pageSize: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  index: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  className: PropTypes.string,
  badgeClassName: PropTypes.string,
};
