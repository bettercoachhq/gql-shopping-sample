import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql'
import type { Follower } from '../domain/users/Followers'
import { Shop, ShopFollowersResponse, ShopListResponse } from '../domain/users/Shop'
import { ThemeListResponse } from '../domain/users/Theme'
import {
  CreateUserPayload,
  SuccessAuthResponse,
  User,
  UsersListResponse,
} from '../domain/users/User'
import {
  CreateAdminPayload,
  ShopBasicInfoPayload,
  ShopContactsInfoPayload,
  ShopFilters,
  UserUpdatePayload,
} from '../domain/users/dto'
import { ShopModel } from '../entities/Shop'
import UserModel from '../entities/User'
import { UserService } from '../services/UserService'
import type ShopiContext from '../types/context'
import type { ShopOnboardingStatus } from '../types/enums'
import {
  decodeAccessToken,
  generateAccessToken,
  generateAuthToken,
} from '../utils/Auth'
import { Container } from '../utils/DIContainer'
import { handleErrorResponse } from '../utils/graphql'

@Resolver(User)
export class UserResolver {
  private userService = Container.get(UserService)

  @Authorized('ADMIN', 'MODERATOR')
  @Query(() => UsersListResponse)
  getUsers(): Promise<UsersListResponse> {
    return this.userService.getUsers()
  }

  @Query(() => User)
  async getUser(
    @Arg('userId', { nullable: true }) userId: string,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<User> {
    let id: string | undefined = userId

    if (!userId) {
      if (authorization) {
        const user = decodeAccessToken(authorization as string)
        id = user?.id
      }
    }

    if (!id) {
      handleErrorResponse(401, 'User ID is required')
    }

    return await this.userService.getUser(id ?? '')
  }

  @Mutation(() => User)
  async updateUser(
    @Arg('payload', () => UserUpdatePayload) payload: UserUpdatePayload,
  ): Promise<User> {
    return await this.userService.updateUser(payload)
  }

  @Query(() => Shop)
  async getShop(
    @Arg('slug', { nullable: true }) slug: string,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<Shop | null> {
    let userId: string | undefined
    if (!slug) {
      // Decode the access token only if slug is not provided

      if (authorization) {
        const user = decodeAccessToken(authorization as string)
        userId = user?.id
      }
    }

    const shop = await this.userService.findExistingShop({
      id: userId ?? '',
      slug: slug ?? '',
    })
    if (!shop) {
      throw handleErrorResponse(500, 'Shop not found')
    }
    return shop
  }

  @Authorized('ADMIN', 'MODERATOR')
  @Query(() => Shop)
  async getShopById(@Arg('shopId') shopId: string): Promise<Shop | null> {
    const shop = await this.userService.getShopById(shopId)
    if (!shop) {
      throw handleErrorResponse(500, 'Shop not found')
    }
    return shop
  }

  @Authorized('ADMIN', 'USER')
  @Mutation(() => String)
  async deleteAccount(
    @Ctx() { authorization }: ShopiContext,

    @Arg('userId', { nullable: true }) userId: string,
  ): Promise<string> {
    let id: string | undefined = userId

    if (!userId) {
      if (authorization) {
        const user = decodeAccessToken(authorization as string)
        id = user?.id
      }
    }

    if (!id) {
      handleErrorResponse(401, 'User ID is required')
    }

    return await this.userService.deleteAccount(id ?? '')
  }

  @Query(() => ThemeListResponse)
  async getThemes(/* @Arg('after') after?: string */): Promise<ThemeListResponse> {
    const themes = await this.userService.findThemes()
    return themes
  }

  @Mutation(() => SuccessAuthResponse)
  async createUser(
    @Arg('payload', () => CreateUserPayload) payload: CreateUserPayload,
  ): Promise<SuccessAuthResponse> {
    const user = await this.userService.createUser(payload)
    const accessToken = generateAccessToken(user.id, user.roles)
    const authToken = generateAuthToken({
      id: user.id,
      roles: user.roles,
    })

    return new SuccessAuthResponse({
      accessToken,
      authToken,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        image: user.image,
        provider: user.provider,
      },
    })
  }

  @Mutation(() => SuccessAuthResponse)
  async userLogin(
    @Arg('email') email: string,
    @Arg('password') password: string,
  ): Promise<SuccessAuthResponse> {
    const user = await this.userService.userLogin(email, password)

    if (user?.provider === 'google') {
      throw handleErrorResponse(
        400,
        'It appears you registered with Google. Please log in using Google.',
      )
    }
    const accessToken = generateAccessToken(user?.id, user?.roles)
    const authToken = generateAuthToken({
      id: user.id,
      roles: user.roles,
    })

    const shop = (await ShopModel.findOne({
      owner: user.id,
    })) as Shop

    return new SuccessAuthResponse({
      accessToken,
      authToken,
      user: {
        id: user.id,
        email: user.email,
        provider: user.provider,
        image: user.image,
        displayName: user.displayName,
        roles: user.roles,
        shop,
        tileDisplay: user.tileDisplay,
      },
    })
  }

  @Mutation(() => SuccessAuthResponse)
  async userGoogleAuth(
    @Arg('payload', () => CreateUserPayload) payload: CreateUserPayload,
  ): Promise<SuccessAuthResponse> {
    const existingUser = await this.userService.findExistingUserByEmail(
      payload?.email!,
    )

    if (existingUser && existingUser?.provider !== 'google') {
      throw handleErrorResponse(
        400,
        'It appears you registered with Email and password.Please continue with Email.',
      )
    }

    if (existingUser && existingUser?.provider === 'google') {
      const user = await this.userService.userLogin(
        payload?.email ?? '',
        payload?.password ?? '',
      )
      const accessToken = generateAccessToken(user?.id, user?.roles)
      const authToken = generateAuthToken({
        id: user?.id,
        roles: user?.roles,
      })
      const shop = (await ShopModel.findOne({
        owner: user.id,
      })) as Shop

      return new SuccessAuthResponse({
        accessToken,
        authToken,
        user: {
          id: user.id,
          email: user.email,
          provider: user.provider,
          image: user.image,
          displayName: user.displayName,
          roles: user.roles,
          shop,
          tileDisplay: user.tileDisplay,
        },
      })
    }
    const user = await this.userService.createUser(payload)
    const accessToken = generateAccessToken(user.id, user.roles)
    const authToken = generateAuthToken({
      id: user.id,
      roles: user.roles,
    })
    const shop = (await ShopModel.findOne({
      owner: user.id,
    })) as Shop

    return new SuccessAuthResponse({
      accessToken,
      authToken,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        shop,
        image: user.image,
        provider: user.provider,
      },
    })
  }

  @Mutation(() => SuccessAuthResponse)
  async verifyEmailOtp(
    @Arg('email') email: string,
    @Arg('otp') otp: number,
  ): Promise<SuccessAuthResponse> {
    // Retrieve stored OTP and verify
    await this.userService.verifyOtp(email, otp)

    // Check if user exists
    const user = await this.userService.findExistingUserByEmail(email)

    // Generate tokens for authentication
    const accessToken = generateAccessToken(user.id, user.roles)
    const authToken = generateAuthToken({ id: user.id, roles: user.roles })

    // Retrieve shop details if user owns one
    const shop = (await ShopModel.findOne({ owner: user.id })) as Shop

    // Clear OTP after successful verification
    this.userService.deleteUserOtp(email)

    // Return successful auth response
    return new SuccessAuthResponse({
      accessToken,
      authToken,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        shop,
        image: user.image,
        provider: user.provider,
      },
    })
  }

  @Mutation(() => SuccessAuthResponse)
  async createAdmin(
    @Arg('payload', () => CreateAdminPayload) payload: CreateAdminPayload,
  ): Promise<SuccessAuthResponse> {
    const user = await this.userService.registerAdmin(payload)
    const accessToken = generateAccessToken(user.id, user.roles)
    const authToken = generateAuthToken({
      id: user.id,
      roles: user.roles,
    })

    return new SuccessAuthResponse({
      accessToken,
      authToken,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        image: user.image,
        provider: user.provider,
      },
    })
  }

  @Mutation(() => SuccessAuthResponse)
  async adminLogin(
    @Arg('email') email: string,
    @Arg('password') password: string,
  ): Promise<SuccessAuthResponse> {
    const user = await this.userService.adminLogin(email, password)
    const accessToken = generateAccessToken(user.id, user.roles)
    const authToken = generateAuthToken({
      id: user.id,
      roles: user.roles,
    })

    return new SuccessAuthResponse({
      accessToken,
      authToken,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        image: user.image,
        provider: user.provider,
      },
    })
  }

  @Mutation(() => String)
  adminLogout(): string {
    return 'OK'
  }

  @Authorized('USER', 'ADMIN')
  @Mutation(() => Shop)
  async createUserShop(
    @Ctx() { authorization }: ShopiContext,
  ): Promise<Shop | null> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    return this.userService.createUserShop(user.id)
  }

  @Mutation(() => Shop)
  async updateShopReason(
    @Ctx() { authorization }: ShopiContext,
    @Arg('reason') reason: string,
  ): Promise<Shop | null> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    const shop = await this.userService.findExistingShop({ id: user.id })

    return this.userService.updateShopReason(
      shop?.id!,
      reason,
      shop?.onboardingStatus as ShopOnboardingStatus,
      user.id,
    )
  }

  @Mutation(() => Shop)
  async updateShopBasicInfo(
    @Ctx() { authorization }: ShopiContext,
    @Arg('payload', () => ShopBasicInfoPayload) payload: ShopBasicInfoPayload,
  ): Promise<Shop | null> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    const shop = await this.userService.findExistingShop({ id: user.id })

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    return this.userService.updateShopBasicInfo(shop.id, payload)
  }

  @Mutation(() => Shop)
  async updateShopThemeInfo(
    @Ctx() { authorization }: ShopiContext,
    @Arg('theme') theme: string,
  ): Promise<Shop | null> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    const shop = await this.userService.findExistingShop({ id: user.id })

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    return this.userService.updateShopThemeInfo(shop.id, theme)
  }

  @Mutation(() => Shop)
  async updateShopSocials(
    @Ctx() { authorization }: ShopiContext,
    @Arg('payload', () => ShopContactsInfoPayload) payload: ShopContactsInfoPayload,
  ): Promise<Shop | null> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    const shop = await this.userService.findExistingShop({ id: user.id })

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    return this.userService.updateShopSocials(shop.id, payload)
  }

  @Mutation(() => Shop)
  async updateShopLoacation(
    @Ctx() { authorization }: ShopiContext,
    @Arg('payload', () => ShopContactsInfoPayload) payload: ShopContactsInfoPayload,
  ): Promise<Shop | null> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    const shop = await this.userService.findExistingShop({ id: user.id })

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    return this.userService.updateShopSocials(shop.id, payload)
  }

  @Mutation(() => Shop)
  async launchShop(@Ctx() { authorization }: ShopiContext): Promise<Shop | null> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    const shop = await this.userService.findExistingShop({ id: user.id })

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    return this.userService.launchShop(shop.id)
  }

  @Mutation(() => Shop)
  async reviewShop(@Ctx() { authorization }: ShopiContext): Promise<Shop | null> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    const shop = await this.userService.findExistingShop({ id: user.id })

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    return this.userService.reviewShop(shop.id)
  }

  @Authorized('ADMIN')
  @Mutation(() => Shop)
  async verifyShop(@Arg('shopId') shopId: string): Promise<Shop | null> {
    return this.userService.verifyShop(shopId)
  }

  @Authorized('ADMIN')
  @Mutation(() => Shop)
  async featureShop(@Arg('shopId') shopId: string): Promise<Shop | null> {
    return this.userService.featureShop(shopId)
  }

  @Mutation(() => Shop)
  async followShop(
    @Ctx() { authorization }: ShopiContext,
    @Arg('shopId') shopId: string,
  ): Promise<Follower | null> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    let userFromDb: User | null
    try {
      userFromDb = (await UserModel.findById(user.id)) as User
    } catch (_error) {
      throw handleErrorResponse(500, 'Error finding user in database')
    }

    if (!userFromDb) {
      throw handleErrorResponse(
        404,
        'User not found. It appears that your account has been removed from our records.',
      )
    }

    // Ensure that the user is properly decoded
    if (!user || !user.id) {
      throw new Error('Invalid user')
    }

    return this.userService.followShop(shopId, user.id)
  }

  @Mutation(() => String)
  async deleteShop(@Arg('shopId') shopId: string): Promise<string> {
    return this.userService.deleteShop(shopId)
  }

  @Query(() => Boolean)
  async isFollowing(
    @Ctx() { authorization }: ShopiContext,
    @Arg('shopId') shopId: string,
  ): Promise<boolean> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    const user: User = decodeAccessToken(authorization as string)

    // Ensure that the user is properly decoded
    if (!user || !user.id) {
      throw new Error('Invalid user')
    }

    return this.userService.isFollowing(shopId, user.id)
  }

  @Query(() => ShopFollowersResponse)
  async getShopFollowers(
    @Arg('shopId') shopId: string,
    @Arg('cursor', { nullable: true }) cursor?: string,
  ): Promise<ShopFollowersResponse> {
    return this.userService.getShopFollowers(shopId, cursor)
  }

  @Mutation(() => String, { nullable: true })
  async viewShop(
    // @Ctx() { authorization }: ShopiContext,
    @Arg('shopId') shopId: string,
  ): Promise<string | null> {
    /*    if (authorization) {
      const user = decodeAccessToken(authorization as string)
      const shop = await this.userService.findExistingShop(user.id)
      if (shop?.id === shopId) {
        return null
      }
    } */
    return this.userService.viewShop(shopId)
  }

  @Authorized('ADMIN', 'MODERATOR')
  @Query(() => ShopListResponse, { nullable: true })
  async getShops(
    @Arg('payload', () => ShopFilters) payload: ShopFilters,
  ): Promise<ShopListResponse | null> {
    return this.userService.getShops(payload)
  }

  @Query(() => ShopListResponse, { nullable: true })
  async getFeaturedShops(): Promise<ShopListResponse | null> {
    return this.userService.getFeaturedShops()
  }

  // Other resolver methods...
  // updateShopShipping -> product level
}
