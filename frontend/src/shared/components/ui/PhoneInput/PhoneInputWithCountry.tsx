import type { FC, ChangeEvent } from 'react';
import { useState, useEffect } from 'react';
import { Phone } from 'lucide-react';
import './PhoneInputWithCountry.css';

export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  flagLabel: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: 'BO', name: 'Bolivia', dialCode: '+591', flagLabel: 'BO (+591)' },
  { code: 'PE', name: 'Perú', dialCode: '+51', flagLabel: 'PE (+51)' },
  { code: 'AR', name: 'Argentina', dialCode: '+54', flagLabel: 'AR (+54)' },
  { code: 'CL', name: 'Chile', dialCode: '+56', flagLabel: 'CL (+56)' },
  { code: 'CO', name: 'Colombia', dialCode: '+57', flagLabel: 'CO (+57)' },
  { code: 'BR', name: 'Brasil', dialCode: '+55', flagLabel: 'BR (+55)' },
  { code: 'ES', name: 'España', dialCode: '+34', flagLabel: 'ES (+34)' },
  { code: 'US', name: 'Estados Unidos', dialCode: '+1', flagLabel: 'US (+1)' },
  { code: 'MX', name: 'México', dialCode: '+52', flagLabel: 'MX (+52)' },
];

export interface PhoneInputWithCountryProps {
  label?: string;
  value?: string;
  onChange: (fullPhoneNumber: string) => void;
  placeholder?: string;
  required?: boolean;
}

export const PhoneInputWithCountry: FC<PhoneInputWithCountryProps> = ({
  label = 'Teléfono de Contacto',
  value = '',
  onChange,
  placeholder = '71234567',
  required = false,
}) => {
  const [selectedDialCode, setSelectedDialCode] = useState<string>('+591');
  const [localNumber, setLocalNumber] = useState<string>('');

  useEffect(() => {
    if (!value) {
      setLocalNumber('');
      return;
    }
    const matchedCountry = COUNTRIES.find((c) => value.startsWith(c.dialCode));
    if (matchedCountry) {
      setSelectedDialCode(matchedCountry.dialCode);
      setLocalNumber(value.slice(matchedCountry.dialCode.length).trim());
    } else {
      setLocalNumber(value.trim());
    }
  }, [value]);

  const handleCountryChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const dial = e.target.value;
    setSelectedDialCode(dial);
    const combined = localNumber.trim() ? `${dial} ${localNumber.trim()}` : '';
    onChange(combined);
  };

  const handleNumberChange = (e: ChangeEvent<HTMLInputElement>) => {
    // Only allow numbers and dashes/spaces
    const clean = e.target.value.replace(/[^0-9\s-]/g, '');
    setLocalNumber(clean);
    const combined = clean.trim() ? `${selectedDialCode} ${clean.trim()}` : '';
    onChange(combined);
  };

  return (
    <div className="brotar-phone-input-wrapper">
      {label && (
        <label className="phone-input-label">
          <Phone size={14} />
          <span>{label}</span>
          {required && <span className="req">*</span>}
        </label>
      )}

      <div className="phone-input-combo">
        <select
          className="phone-country-select"
          value={selectedDialCode}
          onChange={handleCountryChange}
          aria-label="Prefijo de país"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.dialCode}>
              {c.flagLabel} - {c.name}
            </option>
          ))}
        </select>

        <input
          type="tel"
          className="phone-local-input"
          placeholder={placeholder}
          value={localNumber}
          onChange={handleNumberChange}
          required={required}
        />
      </div>
    </div>
  );
};
