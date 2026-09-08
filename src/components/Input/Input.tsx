import './Input.css';

interface InputProps {
  type?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

function Input({ type = 'text', placeholder, value, onChange, label }: InputProps) {
  return (
    <div className="input-wrapper">
      {label && <label className="input-label">{label}</label>}
      <input
        type={type}
        className="input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export default Input;