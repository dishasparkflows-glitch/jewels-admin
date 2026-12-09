import ConfigEntityView from '../../components/common/ConfigEntityView';

const BIRTHMONTH_OPTIONS = [
  { value: '', label: 'None (Optional)' },
  { value: 'January', label: 'January' },
  { value: 'February', label: 'February' },
  { value: 'March', label: 'March' },
  { value: 'April', label: 'April' },
  { value: 'May', label: 'May' },
  { value: 'June', label: 'June' },
  { value: 'July', label: 'July' },
  { value: 'August', label: 'August' },
  { value: 'September', label: 'September' },
  { value: 'October', label: 'October' },
  { value: 'November', label: 'November' },
  { value: 'December', label: 'December' },
];

const GEMSTONE_TYPE_EXTRA_FIELDS = [
  {
    name: 'birthstoneMonth',
    label: 'Birthmonth',
    tableHeader: 'BIRTHMONTH',
    type: 'select',
    options: BIRTHMONTH_OPTIONS,
    position: 'afterName',
    placeholder: 'Select Birthmonth',
    defaultValue: '',
    renderCell: (gt) =>
      gt.birthstoneMonth ? (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#faf5ee] text-[#8f6d43] border border-[#e8d9c2]">
          {gt.birthstoneMonth}
        </span>
      ) : (
        <span className="text-stone-400">—</span>
      ),
  },
];

export default function GemstoneTypesView() {
  return (
    <ConfigEntityView
      title="Gemstone Types"
      singularTitle="Gemstone Type"
      addLabel="Add Type"
      endpoint="/gemstone-types"
      uploadFolder="gemstone-types"
      hasIcon={true}
      hasCode={true}
      codeLabel="Type Code"
      placeholderPrefix="GT"
      extraFields={GEMSTONE_TYPE_EXTRA_FIELDS}
      searchMatcher={(gt, q) => String(gt.birthstoneMonth || '').toLowerCase().includes(q)}
    />
  );
}
