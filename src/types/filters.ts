import type { role } from './enums'

export interface UniqueUserFilter {
    email?: string | null
    id?: string | null
}

export interface UserFilter {
    role: role
    limit: number
    page: number
}

export type VerifyOtpResponse = {
    expired: boolean
    invalid: boolean
    message: string
}
