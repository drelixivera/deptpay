interface StudentDetailsFieldsProps {
  fullName: string;
  matricNumber: string;
  phoneNumber: string;
  onFullNameChange: (value: string) => void;
  onMatricChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  savedName?: string; // when set, shows the "Not <first name>?" link
  onClearSaved: () => void;
}

export const StudentDetailsFields = ({
  fullName,
  matricNumber,
  phoneNumber,
  onFullNameChange,
  onMatricChange,
  onPhoneChange,
  savedName,
  onClearSaved,
}: StudentDetailsFieldsProps) => (
  <div>
    <div className="flex items-center justify-between mb-3">
      <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">
        Student Details
      </label>
      {savedName && (
        <button
          type="button"
          onClick={onClearSaved}
          className="text-[10px] text-emerald-600 font-bold hover:underline cursor-pointer"
        >
          Not {savedName.split(' ')[0]}?
        </button>
      )}
    </div>

    <div className="space-y-3">
      <input
        type="text"
        required
        placeholder="Full Name (e.g. Ojo Daniel)"
        value={fullName}
        onChange={(e) => onFullNameChange(e.target.value)}
        className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
      />
      <div className="grid grid-cols-2 gap-3">
        <input
          type="text"
          required
          placeholder="Matric No (2024...)"
          value={matricNumber}
          onChange={(e) => onMatricChange(e.target.value)}
          className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono uppercase font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
        />
        <input
          type="tel"
          placeholder="WhatsApp (Optional)"
          value={phoneNumber}
          onChange={(e) => onPhoneChange(e.target.value)}
          className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
        />
      </div>
    </div>
  </div>
);
