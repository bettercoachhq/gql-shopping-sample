import { buildSchema } from 'type-graphql'
import shopiAuthChecker from '../middlewares/auth'
import { logger } from '../middlewares/logger'
import { LocationResolver } from '../resolvers/LocationResolvers'
import { MessagesResolver } from '../resolvers/MessagesResolvers'
import { MessagingResolver } from '../resolvers/MessagingResolver'
import { OrderResolver } from '../resolvers/OrderResolvers'
import { PostResolver } from '../resolvers/PostResolvers'
import { ProductResolver } from '../resolvers/ProductResolvers'
import { UserResolver } from '../resolvers/UserResolver'

const schema = await buildSchema({
    resolvers: [
        UserResolver,
        LocationResolver,
        ProductResolver,
        PostResolver,
        OrderResolver,
        MessagesResolver,
        MessagingResolver
    ],
    globalMiddlewares: [logger],
    authChecker: shopiAuthChecker,
    authMode: 'error'
})

export default schema
