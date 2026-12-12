import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { useEffect } from 'react';
import { money } from '../../lib/utils';

export function AnimatedMoney({ value, delay = 0 }: { value: number; delay?: number }) {
  const reduced = useReducedMotion();
  const amount = useMotionValue(reduced || !delay ? value : 0);
  const formatted = useTransform(amount, money);

  useEffect(() => {
    if (reduced || value === 0) {
      amount.set(value);
      return;
    }
    const animation = animate(amount, value, {
      delay,
      duration: delay ? 0.58 : 0.38,
      ease: [0.22, 0.78, 0.24, 1],
    });
    return () => animation.stop();
  }, [amount, value, delay, reduced]);

  // Announce only the final price, even when a change interrupts the previous count.
  return (
    <span>
      <span className="sr-only">{money(value)}</span>
      <motion.span aria-hidden>{formatted}</motion.span>
    </span>
  );
}
