import type { role as roles } from './enums'

export interface IAccessBody {
    id: string
    roles: roles[]
    secret: string
}

export interface IAuthBody {
    id: string
    roles: roles[]
}
