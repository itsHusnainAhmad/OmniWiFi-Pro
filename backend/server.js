const express = require('express');
const os = require('os');
const { exec } = require('child_process');

const app = express();
const PORT = 3001;
const serverStartedAt = new Date();
const connectionTracker = {
  ssid: null,
  startedAt: serverStartedAt,
};

app.use(express.json());

function ensureWindowsOnly() {
  if (process.platform !== 'win32') {
    const error = new Error('OmniWiFi Pro only supports Windows netsh and netstat commands.');
   error.statusCode = 400;
    throw error;
  }
}

function normalizeMacAddress(value) {
  return value ? value.replace(/-/g, ':').toLowerCase() : null;
}

function parsePercent(value) {
  const match = String(value || '').match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

function parseInteger(value) {
  const match = String(value || '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function parseKeyValueOutput(output) {
  return output
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*([^:]+?)\s*:\s*(.*)$/))
    .filter(Boolean)
    .reduce((accumulator, match) => {
      accumulator[match[1].trim()] = match[2].trim();
      return accumulator;
    }, {});
}

function getPrimaryIPv4Address(interfaceName, macAddress) {
  const normalizedName = String(interfaceName || '').toLowerCase();
  const normalizedMac = normalizeMacAddress(macAddress);

  for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
    if (!Array.isArray(addresses)) {
      continue;
    }

    const ipv4Address = addresses.find(
      (entry) => entry.family === 'IPv4' && !entry.internal,
    );

    if (!ipv4Address) {
      continue;
    }

    const sameName = name.toLowerCase() === normalizedName;
    const sameMac = normalizedMac && normalizeMacAddress(ipv4Address.mac) === normalizedMac;

    if (sameName || sameMac) {
      return ipv4Address.address;
    }
  }

  return null;
}

function updateConnectionTracker(ssid) {
  if (!ssid) {
    return;
  }

  if (!connectionTracker.ssid) {
    connectionTracker.ssid = ssid;
    return;
  }

  if (connectionTracker.ssid !== ssid) {
    connectionTracker.ssid = ssid;
    connectionTracker.startedAt = new Date();
  }
}

function getTrackedConnectionStart(isConnected) {
  return isConnected ? connectionTracker.startedAt : null;
}

function getTrackedConnectionDurationSeconds(isConnected) {
  if (!isConnected) {
    return null;
  }

  return Math.max(0, Math.floor((Date.now() - connectionTracker.startedAt.getTime()) / 1000));
}

function runCommand(command) {
  ensureWindowsOnly();

  return new Promise((resolve, reject) => {
    exec(
      command,
      {
        windowsHide: true,
        maxBuffer: 1024 * 1024 * 8,
      },
      (error, stdout, stderr) => {
        if (error) {
          const commandError = new Error(stderr.trim() || stdout.trim() || error.message || 'Command failed.');
          commandError.statusCode = 500;
          commandError.command = command;
          reject(commandError);
          return;
        }

        resolve(stdout);
      },
    );
  });
}

function parseNetworks(output) {
  const networks = [];
  let currentSsid = null;
  let currentAuthentication = null;
  let currentEncryption = null;
  let currentEntry = null;

  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trimEnd();

    const ssidMatch = line.match(/^\s*SSID\s+\d+\s*:\s*(.*)$/);
    if (ssidMatch) {
      currentSsid = ssidMatch[1].trim() || '<hidden network>';
      currentAuthentication = null;
      currentEncryption = null;
      currentEntry = null;
      continue;
    }

    const authenticationMatch = line.match(/^\s*Authentication\s*:\s*(.*)$/);
    if (authenticationMatch) {
      currentAuthentication = authenticationMatch[1].trim() || null;
      continue;
    }

    const encryptionMatch = line.match(/^\s*Encryption\s*:\s*(.*)$/);
    if (encryptionMatch) {
      currentEncryption = encryptionMatch[1].trim() || null;
      continue;
    }

    const bssidMatch = line.match(/^\s*BSSID\s+\d+\s*:\s*(.*)$/);
    if (bssidMatch) {
      currentEntry = {
        ssid: currentSsid,
        bssid: bssidMatch[1].trim() || null,
        signalPercent: null,
        securityType: currentAuthentication,
        encryption: currentEncryption,
        channel: null,
        radioType: null,
      };
      networks.push(currentEntry);
      continue;
    }

    if (!currentEntry) {
      continue;
    }

    const signalMatch = line.match(/^\s*Signal\s*:\s*(.*)$/);
    if (signalMatch) {
      currentEntry.signalPercent = parsePercent(signalMatch[1]);
      continue;
    }

    const radioTypeMatch = line.match(/^\s*Radio type\s*:\s*(.*)$/);
    if (radioTypeMatch) {
      currentEntry.radioType = radioTypeMatch[1].trim() || null;
      continue;
    }

    const channelMatch = line.match(/^\s*Channel\s*:\s*(.*)$/);
    if (channelMatch) {
      currentEntry.channel = parseInteger(channelMatch[1]);
    }
  }

  return networks.sort((left, right) => (right.signalPercent || 0) - (left.signalPercent || 0));
}

function parseCurrentConnection(output) {
  const details = parseKeyValueOutput(output);
  const isConnected = String(details.State || '').toLowerCase() === 'connected';
  const ssid = details.SSID || null;

  if (isConnected && ssid) {
    updateConnectionTracker(ssid);
  }

  const receiveRate = parseInteger(details['Receive rate (Mbps)']);
  const transmitRate = parseInteger(details['Transmit rate (Mbps)']);
  const speedMbps = Math.max(receiveRate || 0, transmitRate || 0) || null;
  const macAddress = normalizeMacAddress(details['Physical address']);

  return {
    connected: isConnected,
    interfaceName: details.Name || null,
    description: details.Description || null,
    ssid,
    bssid: details.BSSID || null,
    signalPercent: parsePercent(details.Signal),
    speedMbps,
    receiveMbps: receiveRate,
    transmitMbps: transmitRate,
    radioType: details['Radio type'] || null,
    authentication: details.Authentication || null,
    ipAddress: getPrimaryIPv4Address(details.Name, macAddress),
    macAddress,
    channel: parseInteger(details.Channel),
    connectedSince: getTrackedConnectionStart(isConnected)?.toISOString() || null,
    connectedDurationSeconds: getTrackedConnectionDurationSeconds(isConnected),
    state: details.State || null,
  };
}

function parseProfiles(output) {
  return output
    .split(/\r?\n/)
    .map((line) => line.match(/All User Profile\s*:\s*(.*)$/))
    .filter(Boolean)
    .map((match) => match[1].trim())
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right));
}

function parsePassword(output) {
  const passwordMatch = output.match(/Key Content\s*:\s*(.*)/i);
  if (!passwordMatch) {
    return null;
  }

  return passwordMatch[1].trim() || null;
}

function parseNetstatStats(output) {
  const match = output.match(/Bytes\s+(\d+)\s+(\d+)/i);
  if (!match) {
    return {
      bytesReceived: null,
      bytesSent: null,
    };
  }

  return {
    bytesReceived: Number(match[1]),
    bytesSent: Number(match[2]),
  };
}

function escapeWindowsArgument(value) {
  return String(value).replace(/"/g, '""').replace(/%/g, '%%');
}

async function getCurrentConnection() {
  const output = await runCommand('netsh wlan show interfaces');
  return parseCurrentConnection(output);
}

function asyncRoute(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

app.get('/api/wifi/networks', asyncRoute(async (_request, response) => {
  const output = await runCommand('netsh wlan show networks mode=bssid');
  response.json({
    networks: parseNetworks(output),
    updatedAt: new Date().toISOString(),
  });
}));

app.get('/api/wifi/current', asyncRoute(async (_request, response) => {
  const currentConnection = await getCurrentConnection();
  response.json({
    ...currentConnection,
    updatedAt: new Date().toISOString(),
  });
}));

app.get('/api/wifi/password/:ssid', asyncRoute(async (request, response) => {
  const ssid = request.params.ssid;
  const escapedSsid = escapeWindowsArgument(ssid);

  try {
    const output = await runCommand(`netsh wlan show profile name="${escapedSsid}" key=clear`);
    const password = parsePassword(output);

    response.json({
      ssid,
      password,
      found: password !== null,
      message: password ? 'Saved password retrieved.' : 'No clear-text password was found for this profile.',
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    if (/not found|cannot find|There is no such wireless interface|profile/i.test(error.message)) {
      response.status(404).json({
        ssid,
        password: null,
        found: false,
        message: `No saved profile was found for ${ssid}.`,
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    throw error;
  }
}));

app.get('/api/wifi/profiles', asyncRoute(async (_request, response) => {
  const output = await runCommand('netsh wlan show profiles');
  response.json({
    profiles: parseProfiles(output),
    updatedAt: new Date().toISOString(),
  });
}));

app.get('/api/wifi/stats', asyncRoute(async (_request, response) => {
  const [interfaceOutput, netstatOutput] = await Promise.all([
    runCommand('netsh wlan show interfaces'),
    runCommand('netstat -e'),
  ]);

  const currentConnection = parseCurrentConnection(interfaceOutput);
  const usageStats = parseNetstatStats(netstatOutput);

  response.json({
    ...usageStats,
    ssid: currentConnection.ssid,
    connectedSince: currentConnection.connectedSince,
    connectionUptimeSeconds: currentConnection.connectedDurationSeconds,
    updatedAt: new Date().toISOString(),
  });
}));

app.get('/api/system/time', asyncRoute(async (_request, response) => {
  const currentConnection = await getCurrentConnection();

  response.json({
    currentDateTime: new Date().toISOString(),
    serverStartedAt: serverStartedAt.toISOString(),
    connectionStartedAt: currentConnection.connectedSince,
    connectionDurationSeconds: currentConnection.connectedDurationSeconds,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
}));

app.get('/', (_request, response) => {
  response.json({
    app: 'OmniWiFi Pro API',
    status: 'ok',
    serverStartedAt: serverStartedAt.toISOString(),
  });
});

app.use((error, request, response, _next) => {
  const statusCode = error.statusCode || 500;
  console.error(`[${new Date().toISOString()}] ${request.method} ${request.path}`, error.message);

  response.status(statusCode).json({
    error: error.message || 'Unexpected error.',
    path: request.path,
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`OmniWiFi Pro backend listening on http://localhost:${PORT}`);
});
