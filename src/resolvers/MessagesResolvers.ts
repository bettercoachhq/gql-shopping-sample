import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql'
import { GetMessagePayload } from '../domain/messages/dto'
import { HelpContact, Message, MessagesListResponse } from '../domain/messages/message'
import { type User, UsersListResponse } from '../domain/users/User'
import { MessageService } from '../services/MessagesService'
import type ShopiContext from '../types/context'
import { decodeAccessToken } from '../utils/Auth'
import { Container } from '../utils/DIContainer'
// import ShopiContext from '../types/context'
//import { decodeAccessToken } from '../utils/Auth'

@Resolver(Message)
export class MessagesResolver {
    private messageService = Container.get(MessageService)

    /*   @Authorized('USER')
  @Query(() => MessagesListResponse)
  async getUserMessages(
    @Ctx() { authorization }: ShopiContext,
    @Arg('recipient') recipient: string,
  ): Promise<MessagesListResponse> {
    let user: User
    if (authorization) {
      user = decodeAccessToken(authorization as string)
    }

    const getPayload = {
      to: recipient,
      from: user?.id ?? '',
    }

    return this.messageService.getUserMessages(getPayload)
  } */

    @Authorized('USER')
    @Query(() => MessagesListResponse)
    async getUserMessages(
        @Ctx() { authorization }: ShopiContext,
        @Arg('recipient') recipient: string
    ): Promise<MessagesListResponse> {
        if (!authorization) {
            throw new Error('Authorization token is missing')
        }

        const user: User = decodeAccessToken(authorization as string)

        const getPayload = {
            to: recipient,
            from: user.id
        }

        return this.messageService.getUserMessages(getPayload)
    }

    @Authorized('USER')
    @Mutation(() => Message)
    async sendMessage(
        //  @Ctx() { authorization }: ShopiContext,
        @Arg('payload', () => GetMessagePayload) payload: GetMessagePayload
    ): Promise<MessagesListResponse> {
        /*  const user = decodeAccessToken(authorization as string)
    const getPayload = {
      to: payload.to,
    } */

        return this.messageService.getUserMessages(payload)
    }

    /*  @Query(() => UsersListResponse)
  async getUserChatList(
    @Ctx() { authorization }: ShopiContext,
  ): Promise<UsersListResponse | null> {
    let user: User
    if (authorization) {
      user = decodeAccessToken(authorization as string)
    }
    return this.messageService.getUserChatList(user?.id ?? '')
  } */

    @Query(() => UsersListResponse)
    async getUserChatList(@Ctx() { authorization }: ShopiContext): Promise<UsersListResponse | null> {
        if (!authorization) {
            return null // or handle this case appropriately
        }

        const user: User = decodeAccessToken(authorization as string)

        return this.messageService.getUserChatList(user.id)
    }

    @Mutation(() => HelpContact)
    async addHelpContact(@Arg('contact') contact: string): Promise<HelpContact> {
        return this.messageService.addHelpContact(contact)
    }
}
