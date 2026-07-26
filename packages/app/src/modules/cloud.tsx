import React, { useState, useEffect } from 'react';
import { createFrontendModule, PageBlueprint } from '@backstage/frontend-plugin-api';
import {
  Header,
  HeaderLabel,
  Page,
  Content,
  ContentHeader,
  InfoCard,
  Table,
  TableColumn,
} from '@backstage/core-components';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  Grid,
  Card,
  CardContent,
  Chip,
  Paper,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Divider,
} from '@material-ui/core';
import CloudIcon from '@material-ui/icons/Cloud';
import LockIcon from '@material-ui/icons/Lock';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import AttachMoneyIcon from '@material-ui/icons/AttachMoney';
import StorageIcon from '@material-ui/icons/Storage';

interface Subscription {
  id: string;
  name: string;
  state: string;
  tenantDisplayName: string;
  user: string;
  isDefault: boolean;
  currentCost: string;
  forecastedCost: string;
  currency: string;
}

interface Resource {
  id: string;
  name: string;
  type: string;
  location: string;
  resourceGroup: string;
  provisioningState: string;
}

const CloudAzurePage = () => {
  const [activeTab, setActiveTab] = useState<'subscriptions' | 'resources'>('subscriptions');
  const [authenticated, setAuthenticated] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<string>('');
  const [loadingAuth, setLoadingAuth] = useState<boolean>(false);

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [selectedSubId, setSelectedSubId] = useState<string>('');
  const [resources, setResources] = useState<Resource[]>([]);
  const [loadingResources, setLoadingResources] = useState<boolean>(false);

  // Check authentication status on mount
  const checkAuthStatus = async () => {
    try {
      const res = await fetch('/api/cloud/azure/status');
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.authenticated) {
          setAuthenticated(true);
          setAuthUser(data.user);
          loadSubscriptions();
        }
      }
    } catch {
      // Fallback handle
    }
  };

  // Load all Azure subscriptions
  const loadSubscriptions = async () => {
    try {
      const res = await fetch('/api/cloud/azure/subscriptions');
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        setSubscriptions(data.subscriptions || []);
        if (data.subscriptions && data.subscriptions.length > 0) {
          const defaultSub = data.subscriptions.find((s: Subscription) => s.isDefault) || data.subscriptions[0];
          setSelectedSubId(defaultSub.id);
        }
      }
    } catch {
      // Fallback handle
    }
  };

  // Fetch resources when selected subscription changes
  const loadResources = async (subId: string) => {
    if (!subId) return;
    setLoadingResources(true);
    try {
      const res = await fetch(`/api/cloud/azure/resources?subscriptionId=${subId}`);
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        setResources(data.resources || []);
      }
    } catch {
      setResources([]);
    } finally {
      setLoadingResources(false);
    }
  };

  useEffect(() => {
    checkAuthStatus();
  }, []);

  useEffect(() => {
    if (selectedSubId && activeTab === 'resources') {
      loadResources(selectedSubId);
    }
  }, [selectedSubId, activeTab]);

  const handleLogin = async () => {
    setLoadingAuth(true);
    try {
      await fetch('/api/cloud/azure/login', { method: 'POST' });
      // Poll until Microsoft account login completes in browser
      const interval = setInterval(async () => {
        try {
          const res = await fetch('/api/cloud/azure/status');
          const contentType = res.headers.get('content-type');
          if (res.ok && contentType && contentType.includes('application/json')) {
            const data = await res.json();
            if (data.authenticated) {
              clearInterval(interval);
              setAuthenticated(true);
              setAuthUser(data.user);
              setLoadingAuth(false);
              loadSubscriptions();
            }
          }
        } catch {
          // Polling fallback
        }
      }, 2000);
    } catch {
      setLoadingAuth(false);
    }
  };

  const subscriptionColumns: TableColumn<Subscription>[] = [
    { title: 'Subscription Name', field: 'name', highlight: true },
    { title: 'Subscription ID', field: 'id' },
    { title: 'Directory / Tenant', field: 'tenantDisplayName' },
    { title: 'Account User', field: 'user' },
    {
      title: 'State',
      field: 'state',
      render: row => (
        <Chip
          size="small"
          label={row.state}
          style={{
            backgroundColor: row.state === 'Enabled' ? '#e8f5e9' : '#ffebee',
            color: row.state === 'Enabled' ? '#2e7d32' : '#c62828',
          }}
        />
      ),
    },
    { title: 'Current Spend', field: 'currentCost' },
    { title: 'Forecasted Value', field: 'forecastedCost' },
  ];

  const resourceColumns: TableColumn<Resource>[] = [
    { title: 'Resource Name', field: 'name', highlight: true },
    { title: 'Resource Type', field: 'type' },
    { title: 'Location', field: 'location' },
    { title: 'Resource Group', field: 'resourceGroup' },
    {
      title: 'Status',
      field: 'provisioningState',
      render: row => (
        <Chip
          size="small"
          label={row.provisioningState || 'Active'}
          color="primary"
        />
      ),
    },
  ];

  return (
    <Page themeId="home">
      <Header
        title="Azure Cloud Portal"
        subtitle="Manage Azure Subscriptions, Cost Analysis & Provisioned Resources"
      >
        <HeaderLabel label="Cloud Provider" value="Microsoft Azure" />
        <HeaderLabel label="Status" value={authenticated ? 'Authenticated' : 'Login Required'} />
      </Header>
      <Content>
        {/* Authentication Top Banner */}
        <Paper style={{ padding: 20, marginBottom: 24 }}>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box display="flex" alignItems="center" gridGap={16}>
              {authenticated ? (
                <CheckCircleIcon style={{ color: '#4caf50', fontSize: 36 }} />
              ) : (
                <LockIcon style={{ color: '#ff9800', fontSize: 36 }} />
              )}
              <Box>
                <Typography variant="h6">
                  Microsoft Azure CLI Authentication
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {authenticated
                    ? `Authenticated as Microsoft Account: ${authUser}`
                    : 'You must authenticate via your Microsoft account before accessing Azure subscriptions and resources.'}
                </Typography>
              </Box>
            </Box>
            <Box>
              {authenticated ? (
                <Chip label="Microsoft Account Authenticated" color="primary" />
              ) : (
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleLogin}
                  disabled={loadingAuth}
                  startIcon={loadingAuth ? <CircularProgress size={20} color="inherit" /> : <LockIcon />}
                >
                  {loadingAuth ? 'Opening Microsoft Auth...' : 'Login via Microsoft Account'}
                </Button>
              )}
            </Box>
          </Box>
        </Paper>

        {!authenticated ? (
          /* Lock Screen when not logged in */
          <Paper style={{ padding: 64, textAlign: 'center' }}>
            <LockIcon style={{ fontSize: 72, color: '#9e9e9e', marginBottom: 16 }} />
            <Typography variant="h5" gutterBottom>
              Authentication Required to View Azure Hub
            </Typography>
            <Typography variant="body1" color="textSecondary" style={{ maxWidth: 520, margin: '0 auto 24px' }}>
              Please authenticate using your Microsoft account via Azure CLI to unlock access to Azure subscriptions, cost breakdowns, and resources.
            </Typography>
            <Button
              variant="contained"
              color="primary"
              size="large"
              onClick={handleLogin}
              disabled={loadingAuth}
              startIcon={loadingAuth ? <CircularProgress size={20} color="inherit" /> : <LockIcon />}
            >
              Authenticate via Microsoft Account
            </Button>
          </Paper>
        ) : (
          /* Authenticated Azure Dashboard */
          <>
            <ContentHeader title="Azure Infrastructure & Cost Portal">
              <Paper variant="outlined">
                <Tabs
                  value={activeTab}
                  onChange={(_e, val) => setActiveTab(val)}
                  indicatorColor="primary"
                  textColor="primary"
                >
                  <Tab value="subscriptions" label="Subscriptions & Costs" icon={<AttachMoneyIcon />} />
                  <Tab value="resources" label="Resources Listing" icon={<StorageIcon />} />
                </Tabs>
              </Paper>
            </ContentHeader>

            <Divider style={{ marginBottom: 24 }} />

            {activeTab === 'subscriptions' ? (
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Table
                    title="All Azure Subscriptions (Cost & Forecasted Value)"
                    options={{ search: true, paging: true, pageSize: 5 }}
                    columns={subscriptionColumns}
                    data={subscriptions}
                  />
                </Grid>
              </Grid>
            ) : (
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Paper style={{ padding: 20, marginBottom: 20 }}>
                    <Box display="flex" alignItems="center" gridGap={16}>
                      <FormControl variant="outlined" style={{ minWidth: 320 }}>
                        <InputLabel id="subscription-select-label">Select Azure Subscription</InputLabel>
                        <Select
                          labelId="subscription-select-label"
                          value={selectedSubId}
                          onChange={e => setSelectedSubId(e.target.value as string)}
                          label="Select Azure Subscription"
                        >
                          {subscriptions.map(sub => (
                            <MenuItem key={sub.id} value={sub.id}>
                              {sub.name} ({sub.id})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      {loadingResources && <CircularProgress size={24} />}
                    </Box>
                  </Paper>
                </Grid>

                <Grid item xs={12}>
                  <Table
                    title={`Resources for Selected Subscription (${resources.length} found)`}
                    options={{ search: true, paging: true, pageSize: 10 }}
                    columns={resourceColumns}
                    data={resources}
                  />
                </Grid>
              </Grid>
            )}
          </>
        )}
      </Content>
    </Page>
  );
};

const cloudPage = PageBlueprint.make({
  name: 'cloud',
  params: {
    path: '/cloud',
    title: 'Cloud',
    icon: <CloudIcon />,
    loader: async () => <CloudAzurePage />,
  },
});

export const cloudModule = createFrontendModule({
  pluginId: 'app',
  extensions: [cloudPage],
});
