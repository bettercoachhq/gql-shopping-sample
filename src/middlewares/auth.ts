import type { AuthCheckerFn, MiddlewareFn } from 'type-graphql'
import type { User } from '../domain/users/User'
import type ShopiContext from '../types/context'
import { decodeAccessToken, isValidSecret } from '../utils/Auth'
import { handleErrorResponse } from '../utils/graphql'
const shopiAuthChecker: AuthCheckerFn<ShopiContext> = async ({ context }, roles): Promise<boolean> => {
    const token = context?.authorization

    if (!token) {
        // No token, restrict access
        return false
    }

    let user: User
    try {
        user = decodeAccessToken(token)
    } catch {
        // Handle decoding errors
        return false
    }

    // No user after decoding, restrict access
    if (!user) {
        return false
    }

    // Check '@Authorized()'
    if (roles.length === 0) {
        // Only authentication required
        return true
    }

    // Check '@Authorized(...)' roles overlap
    return user.roles.some((role) => roles.includes(role))
}

export const shopiHeaderChecker: MiddlewareFn<ShopiContext> = async ({ context: { req } }, next) => {
    if (req.headers['x-shopi-api-key']?.toString() === '' || req.headers['x-shopi-api-key'] === undefined) {
        throw handleErrorResponse(400, 'INVALID X-SHOPI-API-KEY')
    }

    const accessBody = decodeAccessToken(req.headers['x-shopi-api-key']?.toString())
    if (!isValidSecret(accessBody.secret)) {
        throw handleErrorResponse(400, 'INVALID X-SHOPI-API-KEY')
    }

    return await next()
}

export default shopiAuthChecker
