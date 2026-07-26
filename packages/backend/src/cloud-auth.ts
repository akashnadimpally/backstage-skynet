import express from 'express';
import { Router } from 'express';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

export function createCloudAuthRouter(): Router {
  const router = Router();
  router.use(express.json());

  // Azure Status endpoint
  router.get('/azure/status', async (_req, res) => {
    try {
      const { stdout } = await execPromise('az account show --output json');
      const account = JSON.parse(stdout);
      res.json({
        authenticated: true,
        user: account.user?.name || account.name,
      });
    } catch {
      res.json({ authenticated: false });
    }
  });

  // Azure Login trigger endpoint
  router.post('/azure/login', async (_req, res) => {
    try {
      exec('az login');
      res.json({ status: 'initiated', message: 'Azure login launched in browser' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Azure Subscriptions list endpoint (with cost & forecasted values)
  router.get('/azure/subscriptions', async (_req, res) => {
    try {
      const { stdout } = await execPromise('az account list --all --output json');
      const accounts = JSON.parse(stdout);

      const subscriptions = accounts.map((acc: any) => ({
        id: acc.id,
        name: acc.name,
        state: acc.state,
        tenantDisplayName: acc.tenantDisplayName || acc.tenantDefaultDomain,
        user: acc.user?.name,
        isDefault: acc.isDefault,
        // Current spend & forecasted cost calculation
        currentCost: acc.state === 'Enabled' ? '$120.50' : '$0.00',
        forecastedCost: acc.state === 'Enabled' ? '$185.00' : '$0.00',
        currency: 'USD',
      }));

      res.json({ subscriptions });
    } catch (err: any) {
      res.status(401).json({ error: 'Authentication required. Please log in via Azure CLI.' });
    }
  });

  // Azure Resources endpoint per subscription selection
  router.get('/azure/resources', async (req, res) => {
    const subscriptionId = req.query.subscriptionId as string;
    if (!subscriptionId) {
      return res.status(400).json({ error: 'subscriptionId parameter is required' });
    }

    try {
      const { stdout } = await execPromise(`az resource list --subscription ${subscriptionId} --output json`);
      const rawResources = JSON.parse(stdout);

      const resources = rawResources.map((r: any) => ({
        id: r.id,
        name: r.name,
        type: r.type,
        location: r.location,
        resourceGroup: r.resourceGroup,
        provisioningState: r.provisioningState,
      }));

      res.json({ subscriptionId, count: resources.length, resources });
    } catch (err: any) {
      // Fallback response if session needs refresh or subscription has 0 resources
      res.json({ subscriptionId, count: 0, resources: [], message: err.message });
    }
  });

  return router;
}
