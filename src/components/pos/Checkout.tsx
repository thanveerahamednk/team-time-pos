import {
  Banknote,
  Check,
  CircleCheck,
  Coffee,
  CreditCard,
  LoaderCircle,
  Printer,
  ReceiptText,
  Send,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { OUTLET } from '../../config';
import { totals } from '../../lib/domain';
import { money } from '../../lib/utils';
import type { CartItem, Order } from '../../types';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { AnimatedMoney } from './AnimatedMoney';
import './checkout.css';

type CheckoutProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cart: CartItem[];
  customer: string;
  service: string;
  payment: string;
  onPaymentChange: (method: string) => void;
  onConfirm: () => void;
  pending: boolean;
  receipt: Order | null;
  onDismissReceipt: () => void;
};

const methods = [
  { name: 'UPI', icon: Smartphone },
  { name: 'Card', icon: CreditCard },
  { name: 'Cash', icon: Banknote },
];

function Bill({
  cart,
  customer,
  service,
  receipt,
}: Pick<CheckoutProps, 'cart' | 'customer' | 'service' | 'receipt'>) {
  const items = receipt?.items ?? cart;
  const amount = totals(items);
  return (
    <div className="pos-bill-frame">
      <article className="pos-bill" id={receipt ? 'printable-receipt' : undefined}>
        <header>
          <div>
            <strong>
              <Coffee size={18} /> TeaTime Restaurant
            </strong>
            {OUTLET.name} · Outlet #{OUTLET.id}
          </div>
          <div>
            <strong>{receipt?.id ?? 'Order summary'}</strong>
            {receipt ? new Date(receipt.createdAt).toLocaleString('en-IN') : 'Draft'}
          </div>
        </header>
        <div className="pos-bill-customer">
          <div>
            Bill to
            <strong>{receipt?.customer ?? (customer.trim() || 'Walk-in guest')}</strong>
          </div>
          <div>
            Service
            <strong>{receipt?.type ?? service}</strong>
          </div>
        </div>
        <ul>
          {items.map((item) => (
            <li key={item.menuId}>
              <span>
                {item.quantity} × {item.name}
              </span>
              <span>{money(item.quantity * item.price)}</span>
            </li>
          ))}
        </ul>
        <div>
          Subtotal
          {receipt ? (
            <span>{money(amount.subtotal)}</span>
          ) : (
            <AnimatedMoney value={amount.subtotal} delay={0.04} />
          )}
        </div>
        <div>
          GST (5%)
          {receipt ? (
            <span>{money(amount.tax)}</span>
          ) : (
            <AnimatedMoney value={amount.tax} delay={0.08} />
          )}
        </div>
        <div className="receipt-total">
          {receipt ? 'Total' : 'Total to collect'}
          <strong>
            {receipt ? money(receipt.total) : <AnimatedMoney value={amount.total} delay={0.16} />}
          </strong>
        </div>
        {receipt && (
          <p>
            {receipt.paid ? `Paid via ${receipt.payment}` : 'Payment pending'} · {receipt.type}
          </p>
        )}
      </article>
    </div>
  );
}

export function Checkout(props: CheckoutProps) {
  const {
    open,
    onOpenChange,
    payment,
    onPaymentChange,
    onConfirm,
    pending,
    receipt,
    onDismissReceipt,
  } = props;
  return (
    <Dialog
      open={open || !!receipt}
      onOpenChange={(next) => {
        if (receipt && !next) onDismissReceipt();
        else if (!pending) onOpenChange(next);
      }}
      title={receipt ? (receipt.paid ? 'Payment recorded' : 'Order placed') : 'Record payment'}
      description={
        receipt
          ? 'Your order has been sent to the kitchen.'
          : 'Review the bill and choose how your guest is paying.'
      }
    >
      <div className="pos-checkout">
        <Bill {...props} />
        {receipt ? (
          <section className="pos-payment pos-payment-complete">
            <CircleCheck size={38} />
            <h3 role="status">
              {receipt.paid ? `Paid via ${receipt.payment}` : 'Payment pending'}
            </h3>
            <p>
              {receipt.paid ? 'Your receipt is ready to print.' : 'Collect payment at the cashier.'}
            </p>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer size={16} /> Print receipt
            </Button>
            <Button onClick={onDismissReceipt}>
              <ReceiptText size={16} /> Next order
            </Button>
          </section>
        ) : (
          <section className="pos-payment" aria-busy={pending}>
            <h3>
              <Wallet size={18} /> Payment method
            </h3>
            <div className="pos-methods">
              {methods.map(({ name, icon: Icon }) => (
                <button
                  key={name}
                  aria-pressed={payment === name}
                  disabled={pending}
                  onClick={() => onPaymentChange(name)}
                >
                  <Icon size={18} />
                  {name}
                  {payment === name && <Check className="pos-method-check" size={16} />}
                </button>
              ))}
            </div>
            <p className="pos-payment-note">
              <Sparkles size={15} />
              Confirm the payment on your terminal or with your guest before recording it here.
            </p>
            <Button disabled={pending || !props.cart.length} onClick={onConfirm}>
              {pending ? (
                <>
                  <LoaderCircle className="spin" size={17} /> Saving order…
                </>
              ) : (
                <>
                  <Send size={15} /> Record {payment} payment
                </>
              )}
            </Button>
          </section>
        )}
      </div>
    </Dialog>
  );
}
