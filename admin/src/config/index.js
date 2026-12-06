const serverUrl = (import.meta.env.VITE_SERVER_URL || '').replace(/\/+$/, '');
const config = {
  API_BASE_URL: `${serverUrl}/api`,
  SERVER_BASE_URL: serverUrl,
};

// 导出配置
export default config;

// 导出具体配置项
export const { API_BASE_URL, SERVER_BASE_URL } = config;
