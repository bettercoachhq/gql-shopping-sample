export enum role {
    USER = 'USER',
    MODERATOR = 'MODERATOR',
    ADMIN = 'ADMIN'
}

export enum Language {
    ENGLISH = 'ENGLISH',
    KISWAHILI = 'KISWAHILI'
}

export enum PaymentStatus {
    PayoutDone = 'Payout Done',
    PayoutPending = 'PayoutPending',
    PayoutDeclined = ' PayoutDeclined'
}

export enum InquiryStatus {
    NEW = 'NEW',
    VIEWED = ' VIEWED'
}

export enum ShopOnboardingStatus {
    WaitingShopReason = 'waiting_shop_reason',
    WaitingBasicInfoSetup = 'waiting_basic_info_setup',
    WaitingThemeSelection = 'waiting_theme_selection',
    WaitingSocialLinks = 'waiting_social_links',
    WaitingStocking = 'waiting_stocking',
    WaitingShopLaunch = 'waiting_shop_launch',
    Done = 'done'
}

export interface PaginationOptions {
    first: number
    after: string | undefined
    sortBy?: string
    sortDir?: 'ASC' | 'DESC'
    limitFields?: string
    populateOptions?: string
    search?: string
}
