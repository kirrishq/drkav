"use client";

import {
  forwardRef,
  type ChangeEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  useState,
} from "react";

import { Input } from "./input";
import { cn } from "./lib/cn";

const RUSSIAN_PHONE_PATTERN =
  "\\+7 \\([0-9]{3}\\) [0-9]{3}-[0-9]{2}-[0-9]{2}";
const INTERNATIONAL_PHONE_PATTERN = "\\+[0-9]{8,15}";
const MAX_PHONE_DIGITS = 15;

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatRussianPhone(value: string, includeCountryCode = true) {
  const sourceDigits = digitsOnly(value);

  if (!sourceDigits) {
    return "";
  }

  const nationalDigits =
    sourceDigits.startsWith("7") || sourceDigits.startsWith("8")
      ? sourceDigits.slice(1, 11)
      : sourceDigits.slice(0, 10);

  let formatted = includeCountryCode ? "+7" : "";

  if (nationalDigits.length > 0) {
    formatted += includeCountryCode
      ? ` (${nationalDigits.slice(0, 3)}`
      : `(${nationalDigits.slice(0, 3)}`;
  }

  if (nationalDigits.length >= 3) {
    formatted += ")";
  }

  if (nationalDigits.length > 3) {
    formatted += ` ${nationalDigits.slice(3, 6)}`;
  }

  if (nationalDigits.length > 6) {
    formatted += `-${nationalDigits.slice(6, 8)}`;
  }

  if (nationalDigits.length > 8) {
    formatted += `-${nationalDigits.slice(8, 10)}`;
  }

  return formatted;
}

function formatInternationalPhone(value: string): string {
  const sourceDigits = digitsOnly(value).slice(0, MAX_PHONE_DIGITS);
  return sourceDigits ? `+${sourceDigits}` : "+";
}

function isRussianPhone(value: string): boolean {
  const trimmedValue = value.trim();
  const sourceDigits = digitsOnly(trimmedValue);

  // Digits without a leading plus are kept compatible with the old Russian mask.
  return !trimmedValue.startsWith("+") || sourceDigits.startsWith("7");
}

function formatPhoneValue(value: string): string {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return "+7";
  }

  if (trimmedValue === "+") {
    return "+";
  }

  return isRussianPhone(trimmedValue)
    ? formatRussianPhone(trimmedValue)
    : formatInternationalPhone(trimmedValue);
}

export type PhoneInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "inputMode" | "maxLength" | "minLength" | "pattern" | "type"
>;

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  (
    {
      autoComplete = "tel",
      className,
      defaultValue,
      name,
      onChange,
      onKeyDown: onKeyDownProp,
      placeholder = "+7 (900) 000-00-00",
      value,
      ...props
    },
    ref,
  ) => {
    const [uncontrolledValue, setUncontrolledValue] = useState(() =>
      defaultValue === undefined ? "" : formatPhoneValue(String(defaultValue)),
    );
    const isControlled = value !== undefined;
    const sourceValue = isControlled ? String(value) : uncontrolledValue;
    const displayedValue = formatPhoneValue(sourceValue);
    const russianPhone = isRussianPhone(displayedValue);

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = formatPhoneValue(event.currentTarget.value);

      event.currentTarget.value = nextValue;
      if (!isControlled) setUncontrolledValue(nextValue);
      onChange?.(event);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      const start = input.selectionStart ?? 0;
      const end = input.selectionEnd ?? start;
      const isDeletion = event.key === "Backspace" || event.key === "Delete";

      if (isDeletion && start === 0 && end > 0) {
        event.preventDefault();
        onKeyDownProp?.(event);
        return;
      }

      if (isDeletion && event.key === "Backspace" && start === 1 && end === 1) {
        event.preventDefault();
        onKeyDownProp?.(event);
        return;
      }

      if (isDeletion && event.key === "Delete" && start === 0 && end === 0) {
        event.preventDefault();
        onKeyDownProp?.(event);
        return;
      }

      onKeyDownProp?.(event);
    };

    return (
      <div className="phone-input" data-disabled={props.disabled || undefined}>
        <Input
          {...props}
          autoComplete={autoComplete}
          className={cn("phone-input__input", className)}
          inputMode={russianPhone ? "tel" : "numeric"}
          maxLength={russianPhone ? 18 : 16}
          minLength={russianPhone ? 18 : 9}
          name={name}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          pattern={russianPhone ? RUSSIAN_PHONE_PATTERN : INTERNATIONAL_PHONE_PATTERN}
          placeholder={placeholder}
          ref={ref}
          type="tel"
          value={displayedValue}
        />
      </div>
    );
  },
);

PhoneInput.displayName = "PhoneInput";
