/** Single error envelope shared by every 4xx/5xx response (ARCH-028). */
export interface ApiErrorDetail {
  field: string;
  code: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export function errorBody(
  code: string,
  message: string,
  details?: ApiErrorDetail[],
): ApiErrorBody {
  return {
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
    },
  };
}
