import classNames from 'classnames';
import { product } from '@/lib/amilcar/product';

export default function ProductIdentity({
  centered = false,
}: {
  centered?: boolean;
}) {
  return (
    <span
      className={classNames(
        'inline-flex items-center gap-3 text-foreground',
        centered && 'justify-center'
      )}
    >
      <img
        src={product.iconUrl}
        alt=""
        width={36}
        height={36}
        className="rounded-lg"
      />
      <span className="text-lg font-semibold tracking-tight">
        {product.name}
      </span>
    </span>
  );
}
