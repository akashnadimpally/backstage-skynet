import { createApp } from '@backstage/frontend-defaults';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import { navModule } from './modules/nav';
import { authModule } from './modules/auth';
import { homeModule } from './modules/home';
import { kdashmModule } from './modules/kdashm';
import { cloudModule } from './modules/cloud';

export default createApp({
  features: [catalogPlugin, navModule, authModule, homeModule, kdashmModule, cloudModule],
});




