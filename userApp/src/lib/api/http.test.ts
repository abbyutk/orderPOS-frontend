import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { ApiError, NetworkError, UnexpectedResponseError, toUserMessage } from './errors';
import { apiClient, cleanParams, http } from './http';

const originalAdapter = apiClient.defaults.adapter;
let requests: InternalAxiosRequestConfig[] = [];

function setAdapter(adapter: AxiosAdapter) {
  apiClient.defaults.adapter = (cfg) => {
    requests.push(cfg);
    return adapter(cfg);
  };
}

/** Mimics the real adapters: raw string body, rejected with AxiosError outside 2xx. */
function respondWith(body: unknown, status = 200) {
  setAdapter(async (cfg) => {
    const response: AxiosResponse = {
      data: typeof body === 'string' ? body : JSON.stringify(body),
      status,
      statusText: '',
      headers: new AxiosHeaders({ 'Content-Type': 'application/json' }),
      config: cfg,
    };
    if (status >= 200 && status < 300) return response;
    throw new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_RESPONSE, cfg, null, response);
  });
}

beforeEach(() => {
  requests = [];
});

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
});

describe('cleanParams', () => {
  it('drops empty query values', () => {
    expect(cleanParams({ lat: 1.5, lng: -2, empty: '', none: undefined, nil: null, q: 'a b' })).toEqual({ lat: 1.5, lng: -2, q: 'a b' });
    expect(cleanParams({ empty: '' })).toBeUndefined();
  });
});

describe('http', () => {
  it('unwraps the envelope', async () => {
    respondWith({ success: true, message: 'ok', status_code: '200', data: { value: 1 } });
    await expect(http.get<{ value: number }>('/x')).resolves.toEqual({ data: { value: 1 }, message: 'ok' });
  });

  it('sends the ngrok skip-warning header and query params', async () => {
    respondWith({ success: true, message: 'ok', status_code: '200', data: {} });
    await http.get('/outlet/list', { query: { lat: 1, q: '' } });
    const req = requests[0];
    expect(req?.headers.get('ngrok-skip-browser-warning')).toBe('true');
    expect(req?.baseURL).toBe('/api/pos');
    expect(req?.url).toBe('/outlet/list');
    expect(req?.params).toEqual({ lat: 1 });
  });

  it('sends form fields as FormData', async () => {
    respondWith({ success: true, message: 'ok', status_code: '200', data: {} });
    await http.post('/outlet/session/start', { form: { qr_token: 'abc', skip: undefined } });
    const req = requests[0];
    expect(req?.method).toBe('post');
    const form = req?.data as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect(form.get('qr_token')).toBe('abc');
    expect(form.has('skip')).toBe(false);
  });

  it('throws ApiError with validation details when success is false', async () => {
    respondWith({ success: false, message: 'Invalid', status_code: '400', data: { errorList: ['qr_token is required'] } }, 400);
    const error = await http.get('/x').catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
    expect(toUserMessage(error)).toBe('qr_token is required');
  });

  it('throws ApiError when a 2xx response reports success false', async () => {
    respondWith({ success: false, message: 'Nope', status_code: '200', data: null });
    await expect(http.get('/x')).rejects.toBeInstanceOf(ApiError);
  });

  it('throws UnexpectedResponseError for non-envelope bodies (e.g. empty 500)', async () => {
    respondWith('', 500);
    await expect(http.get('/x')).rejects.toBeInstanceOf(UnexpectedResponseError);
  });

  it('throws UnexpectedResponseError for an HTML page served with 200', async () => {
    respondWith('<!DOCTYPE html><html></html>');
    await expect(http.get('/x')).rejects.toBeInstanceOf(UnexpectedResponseError);
  });

  it('throws UnexpectedResponseError when data is missing', async () => {
    respondWith({ success: true, message: 'ok', status_code: '200', data: null });
    await expect(http.get('/x')).rejects.toBeInstanceOf(UnexpectedResponseError);
  });

  it('wraps network failures', async () => {
    setAdapter(async (cfg) => {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, cfg);
    });
    const error = await http.get('/x').catch((err: unknown) => err);
    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).timedOut).toBe(false);
  });

  it('reports timeouts', async () => {
    setAdapter(async (cfg) => {
      expect(cfg.timeout).toBe(10);
      throw new AxiosError('timeout of 10ms exceeded', AxiosError.ETIMEDOUT, cfg);
    });
    const error = await http.get('/x', { timeoutMs: 10 }).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).timedOut).toBe(true);
  });

  it('turns caller aborts into an AbortError', async () => {
    respondWith({ success: true, message: 'ok', status_code: '200', data: {} });
    const controller = new AbortController();
    controller.abort();
    const error = await http.get('/x', { signal: controller.signal }).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(DOMException);
    expect((error as DOMException).name).toBe('AbortError');
  });
});
