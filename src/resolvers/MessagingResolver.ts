import { Arg, Mutation, Resolver } from 'type-graphql'

import { MessagingService } from '../services/MessagingService'
import { Container } from '../utils/DIContainer'

@Resolver()
export class MessagingResolver {
    private messageService = Container.get(MessagingService)

    @Mutation(() => String)
    async sendLoginOtpSms(@Arg('phoneNumber') phoneNumber: string): Promise<string> {
        return this.messageService.sendLoginOtpSms(phoneNumber)
    }

    @Mutation(() => String)
    async sendLoginOtpEmail(@Arg('email') email: string): Promise<string> {
        return this.messageService.sendLoginOtpEmail(email)
    }
}
