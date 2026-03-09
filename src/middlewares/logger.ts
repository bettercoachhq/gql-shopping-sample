import type { MiddlewareFn } from 'type-graphql'
import type ShopiContext from '../types/context'

// eslint-disable-next-line no-empty-pattern
export const logger: MiddlewareFn<ShopiContext> = async (_, next) => {
    return await next()
}
