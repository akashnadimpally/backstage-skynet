import React, { useState } from 'react';
import { createFrontendModule, PageBlueprint } from '@backstage/frontend-plugin-api';
import {
  Header,
  HeaderLabel,
  Page,
  Content,
  ContentHeader,
} from '@backstage/core-components';
import { IconButton, Tooltip, Box, Button } from '@material-ui/core';
import DashboardIcon from '@material-ui/icons/Dashboard';
import RefreshIcon from '@material-ui/icons/Refresh';
import OpenInNewIcon from '@material-ui/icons/OpenInNew';

const KDashMPage = () => {
  const [key, setKey] = useState(0);

  const handleRefresh = () => {
    setKey(prev => prev + 1);
  };

  const handleOpenExternal = () => {
    window.open('http://localhost:3500', '_blank', 'noopener,noreferrer');
  };

  return (
    <Page themeId="home">
      <Header
        title="Kubernetes Dashboard"
        subtitle="kdashm cluster visualizer & management"
      >
        <HeaderLabel label="Status" value="Live" />
        <HeaderLabel label="Port" value="3500" />
      </Header>
      <Content noPadding style={{ padding: 0, height: 'calc(100vh - 140px)' }}>
        <ContentHeader title="Cluster Overview">
          <Box display="flex" alignItems="center" gridGap={8}>
            <Tooltip title="Refresh Dashboard">
              <IconButton onClick={handleRefresh} color="inherit">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Button
              variant="outlined"
              color="primary"
              startIcon={<OpenInNewIcon />}
              onClick={handleOpenExternal}
            >
              Open External
            </Button>
          </Box>
        </ContentHeader>
        <Box style={{ width: '100%', height: 'calc(100% - 70px)', border: 0 }}>
          <iframe
            key={key}
            src="http://localhost:3500"
            title="kdashm Kubernetes Dashboard"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              borderRadius: '4px',
            }}
          />
        </Box>
      </Content>
    </Page>
  );
};

const kdashmPage = PageBlueprint.make({
  name: 'kdashm',
  params: {
    path: '/kdashm',
    title: 'Kubernetes',
    icon: <DashboardIcon />,
    loader: async () => <KDashMPage />,
  },
});

export const kdashmModule = createFrontendModule({
  pluginId: 'app',
  extensions: [kdashmPage],
});
