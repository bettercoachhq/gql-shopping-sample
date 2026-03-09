const commonStatusCodes: Record<number, string> = {
    200: 'OK',
    201: 'CREATED',
    301: 'MOVED_PERMANENTLY',
    302: 'FOUND',
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    406: 'NOT_ACCEPTABLE',
    409: 'EXISTS',
    410: 'GONE',
    413: 'PAYLOAD_TOO_LARGE',
    416: 'RANGE_NOT_SATISFIABLE',
    500: 'INTERNAL_SERVER_ERROR',
    503: 'SERVICE_UNAVAILABLE'
}

export type HTTPCode = 200 | 201 | 301 | 302 | 400 | 401 | 403 | 404 | 406 | 410 | 409 | 413 | 416 | 500 | 503

export function fetchHTTP(code: HTTPCode): string {
    return commonStatusCodes[code]
}
