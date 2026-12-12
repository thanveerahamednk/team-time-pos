import { useEffect, useId, useRef, useState } from 'react';
import { Delete, Minus, Plus } from 'lucide-react';
import { money } from '../../lib/utils';
import { useStore } from '../../store';
import type { CartItem } from '../../types';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { AnimatedMoney } from './AnimatedMoney';
import './quantity-editor.css';

type QuantityProps = { item: CartItem; disabled: boolean };

export function QuantityEditor({ item, disabled }: QuantityProps) {
  const [open, setOpen] = useState(false);
  const changeQuantity = useStore((state) => state.changeQuantity);
  return (
    <>
      <div className="pos-quantity">
        <button
          type="button"
          aria-label={`Remove one ${item.name}`}
          disabled={disabled}
          onClick={() => changeQuantity(item.menuId, -1)}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          aria-label={`Edit quantity for ${item.name}`}
          aria-haspopup="dialog"
          title="Edit quantity"
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          <span key={item.quantity}>{item.quantity}</span>
        </button>
        <button
          type="button"
          aria-label={`Add one ${item.name}`}
          disabled={disabled || item.quantity >= 999}
          onClick={() => changeQuantity(item.menuId, 1)}
        >
          <Plus size={14} />
        </button>
      </div>
      <Dialog
        title="Edit quantity"
        description={`${item.name} · ${money(item.price)} each`}
        open={open}
        onOpenChange={setOpen}
      >
        <QuantityPad
          item={item}
          disabled={disabled}
          onCancel={() => setOpen(false)}
          onApply={(quantity) => {
            changeQuantity(item.menuId, quantity - item.quantity);
            setOpen(false);
          }}
        />
      </Dialog>
    </>
  );
}

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Backspace'];

function QuantityPad({
  item,
  disabled,
  onCancel,
  onApply,
}: QuantityProps & { onCancel: () => void; onApply: (quantity: number) => void }) {
  const [draft, setDraft] = useState(String(item.quantity));
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const quantity = Number(draft);
  const valid = /^\d{1,3}$/.test(draft) && quantity > 0;

  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  function press(key: string) {
    const field = input.current;
    if (!field) return;
    // Use the same selection and caret for touch keys and physical keyboards.
    if (key === 'Clear') field.select();
    const start = field.selectionStart ?? 0;
    const end = field.selectionEnd ?? start;
    const eraseLeft = key === 'Backspace' && start === end;
    field.setRangeText(
      key.length === 1 ? key : '',
      eraseLeft ? Math.max(0, start - 1) : start,
      end,
      'end',
    );
    setDraft(field.value);
    field.focus();
  }

  return (
    <form
      className="pos-quantity-pad"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && !disabled) onApply(quantity);
      }}
    >
      <div className="pos-quantity-preview">
        <label>
          Quantity
          <input
            ref={input}
            type="text"
            inputMode="none"
            autoComplete="off"
            aria-invalid={!valid}
            aria-describedby={hintId}
            disabled={disabled}
            defaultValue={item.quantity}
            onInput={(event) => setDraft(event.currentTarget.value)}
          />
        </label>
        <div>
          Line total
          <output>{valid ? <AnimatedMoney value={item.price * quantity} /> : '—'}</output>
        </div>
      </div>
      <p id={hintId} className={valid ? undefined : 'invalid'}>
        Enter a whole number from 1 to 999.
      </p>
      <div className="pos-quantity-keys">
        {keys.map((key) => (
          <button
            type="button"
            key={key}
            aria-label={key}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => press(key)}
          >
            {key === 'Backspace' ? <Delete size={19} /> : key}
          </button>
        ))}
      </div>
      <div className="pos-quantity-actions">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={disabled || !valid}>
          Apply quantity
        </Button>
      </div>
    </form>
  );
}
