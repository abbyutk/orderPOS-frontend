import type { CustomerOtpData, CustomerVerifyData } from '@/types/api';
import { UnexpectedResponseError } from './errors';
import { http } from './http';

export interface RequestOtpInput {
  name: string;
  phone: string;
  countryCode: string;
}

export interface VerifyOtpInput {
  phone: string;
  countryCode: string;
  code: string;
}

export async function requestOtp({ name, phone, countryCode }: RequestOtpInput): Promise<{ statusCode: string; message: string }> {
  const { data, message } = await http.post<CustomerOtpData>('/auth/customer/login', {
    form: { phone, country_code: countryCode, name },
  });
  return { statusCode: data.status_code, message };
}

export async function verifyOtp({ phone, countryCode, code }: VerifyOtpInput): Promise<CustomerVerifyData> {
  const path = '/auth/customer/verify';
  const { data } = await http.post<CustomerVerifyData>(path, {
    form: { phone, country_code: countryCode, code },
  });
  if (!data.token) throw new UnexpectedResponseError('Response is missing "token"', 200, path);
  return data;
}
