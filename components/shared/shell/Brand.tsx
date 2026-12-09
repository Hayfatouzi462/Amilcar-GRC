import ProductIdentity from '@/components/amilcar/ProductIdentity';
import Link from 'next/link';
import { useRouter } from 'next/router';

const Brand = () => {
  const { query } = useRouter();
  const slug = query.slug as string | undefined;

  if (!slug) {
    return (
      <div className="flex pt-6 shrink-0 items-center text-xl font-bold gap-2">
        <ProductIdentity />
      </div>
    );
  }

  return (
    <Link href={`/teams/${slug}/dashboard`}>
      <div className="flex pt-6 shrink-0 items-center text-xl font-bold gap-2 cursor-pointer hover:opacity-80 transition-opacity">
        <ProductIdentity />
      </div>
    </Link>
  );
};

export default Brand;
