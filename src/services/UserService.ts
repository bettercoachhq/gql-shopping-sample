import argon2 from 'argon2'
import { Service } from 'typedi'
import type { UserRepository } from './../repositories/UserRepository'

import dayjs from 'dayjs'
import type { Follower } from '../domain/users/Followers'
import type { Shop, ShopFollowersResponse, ShopListResponse } from '../domain/users/Shop'
import type { ThemeListResponse } from '../domain/users/Theme'
import type { CreateUserPayload, User, UsersListResponse } from '../domain/users/User'
import type {
    CreateAdminPayload,
    ShopBasicInfoPayload,
    ShopContactsInfoPayload,
    ShopFilters,
    UserUpdatePayload
} from '../domain/users/dto'
import UserModel from '../entities/User'
import { type ShopOnboardingStatus, role } from '../types/enums'
import { handleErrorResponse } from '../utils/graphql'

@Service()
export class UserService {
    constructor(private userRepository: UserRepository) {}

    async getUsers(): Promise<UsersListResponse> {
        return this.userRepository.getUsers()
    }

    async getUser(id: string): Promise<User> {
        return this.userRepository.getUser(id)
    }

    async deleteAccount(id: string): Promise<string> {
        return this.userRepository.deleteAccount(id)
    }

    async updateUser(payload: UserUpdatePayload): Promise<User> {
        return this.userRepository.updateUser(payload)
    }

    async getUserById(userId: string): Promise<User> {
        const user = await this.userRepository.findExistingUser({
            id: userId
        })

        if (user == null) {
            throw handleErrorResponse(404, 'user not found')
        }

        return user as User
    }

    async findExistingUserByEmail(email: string) {
        const existingUser = await this.userRepository.findExistingUser({
            email
        })

        return existingUser as unknown as User
    }

    async createUser(payload: CreateUserPayload): Promise<User> {
        const existingUser = await this.userRepository.findExistingUser({
            email: payload.email
        })
        if (payload?.password) {
            payload.password = await argon2.hash(payload?.password)
        }

        if (existingUser != null) {
            throw handleErrorResponse(400, 'email address is already taken,')
        }

        return await this.userRepository.createUser(payload)
    }

    async userLogin(email: string, password: string): Promise<User> {
        return await this.userRepository.userLogin(email, password)
    }

    async createUserShop(userId: string): Promise<Shop | null> {
        return await this.userRepository.createUserShop(userId)
    }

    async findExistingShop({
        id,
        slug
    }: {
        id: string
        slug?: string
    }): Promise<Shop | null> {
        return await this.userRepository.findExistingShop({ id, slug })
    }

    async getShopById(shopId: string): Promise<Shop | null> {
        return await this.userRepository.getShopById(shopId)
    }

    async updateShopReason(
        shopId: string,
        reason: string,
        onboardingStatus: ShopOnboardingStatus,
        userId: string
    ): Promise<Shop | null> {
        return await this.userRepository.updateShopReason(shopId, reason, onboardingStatus, userId)
    }

    async updateShopBasicInfo(shopId: string, basicInfoPayload: ShopBasicInfoPayload): Promise<Shop | null> {
        return await this.userRepository.updateShopBasicInfo(shopId, basicInfoPayload)
    }

    async updateShopThemeInfo(shopId: string, theme: string): Promise<Shop | null> {
        return await this.userRepository.updateShopThemeInfo(shopId, theme)
    }

    async updateShopSocials(shopId: string, payload: ShopContactsInfoPayload): Promise<Shop | null> {
        return await this.userRepository.updateShopSocials(shopId, payload)
    }

    async launchShop(shopId: string): Promise<Shop | null> {
        return await this.userRepository.launchShop(shopId)
    }

    async reviewShop(shopId: string): Promise<Shop | null> {
        return await this.userRepository.reviewShop(shopId)
    }

    async verifyShop(shopId: string): Promise<Shop | null> {
        return await this.userRepository.verifyShop(shopId)
    }
    async featureShop(shopId: string): Promise<Shop | null> {
        return await this.userRepository.featureShop(shopId)
    }

    async deleteShop(shopId: string): Promise<string> {
        return await this.userRepository.deleteShop(shopId)
    }

    async findThemes(): Promise<ThemeListResponse> {
        return await this.userRepository.findThemes()
    }

    async followShop(shopId: string, userId: string): Promise<Follower | null> {
        return await this.userRepository.followShop(shopId, userId)
    }

    async isFollowing(shopId: string, userId: string): Promise<boolean> {
        return await this.userRepository.isFollowing(shopId, userId)
    }

    async getShopFollowers(shopId: string, cursor?: string): Promise<ShopFollowersResponse> {
        return await this.userRepository.getShopFollowers(shopId, cursor)
    }

    async viewShop(shopId: string): Promise<string> {
        return await this.userRepository.viewShop(shopId)
    }

    async registerAdmin(payload: CreateAdminPayload): Promise<User> {
        const existingUser = await this.userRepository.findExistingAdmin(payload?.email ?? '')

        payload.password = await argon2.hash(payload.password)

        if (existingUser != null) {
            throw handleErrorResponse(400, 'email address is already taken')
        }

        if (!payload.roles.includes(role.ADMIN)) {
            payload.roles.push(role.ADMIN)
        }

        return await this.userRepository.createAdmin(payload)
    }

    async adminLogin(email: string, password: string): Promise<User> {
        const existingAdmin = await this.userRepository.findExistingAdmin(email)

        if (existingAdmin === null) {
            throw handleErrorResponse(404, 'admin not found')
        }

        if (!(await argon2.verify(existingAdmin.password as string, password))) {
            throw handleErrorResponse(400, 'admin email/password is invalid')
        }

        return existingAdmin
    }

    async getShops(payload: ShopFilters): Promise<ShopListResponse> {
        return await this.userRepository.getShops(payload)
    }

    async getFeaturedShops(): Promise<ShopListResponse> {
        return await this.userRepository.getFeaturedShops()
    }

    async verifyOtp(email: string, inputOtp: number): Promise<string> {
        const user = await UserModel.findOne({ email }).select('otp otpExpiresAt')

        if (!user) {
            throw handleErrorResponse(404, 'User not found')
        }

        const { otp, otpExpiresAt } = user

        // Check if OTP has expired
        if (dayjs().isAfter(dayjs(otpExpiresAt))) {
            await UserModel.updateOne({ email }, { $unset: { otp: 1, otpExpiresAt: 1 } })
            throw handleErrorResponse(400, 'The OTP has expired. Please request a new one.')
        }

        // Check if OTP is invalid
        if (otp !== inputOtp) {
            throw handleErrorResponse(400, 'The provided OTP is incorrect. Please try again.')
        }

        return await this.userRepository.verifyOtp(email)
    }

    async deleteUserOtp(email: string): Promise<string> {
        return await this.userRepository.deleteUserOtp(email)
    }

    // Other service methods...
}
