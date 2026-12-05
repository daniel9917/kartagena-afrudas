"use client";

type QuantityStepperProps = {
  value: number;
  max: number;
  label: string;
  onChange: (quantity: number) => void;
};

export function QuantityStepper({
  value,
  max,
  label,
  onChange,
}: QuantityStepperProps) {
  return (
    <div className="quantity-stepper" role="group" aria-label={label}>
      <button
        type="button"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label={`Quitar una unidad de ${label}`}
      >
        −
      </button>
      <output aria-live="polite">{value}</output>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={`Agregar una unidad de ${label}`}
      >
        +
      </button>
    </div>
  );
}
