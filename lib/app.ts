import packageInfo from '../package.json';
import env from './env';
import { product } from './amilcar/product';

const app = {
  version: packageInfo.version,
  name: product.name,
  emailLogoUrl: env.appUrl + product.iconUrl,
  url: 'http://localhost:4002',
};

export default app;
