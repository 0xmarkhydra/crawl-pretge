const { PrismaClient } = require('@prisma/client');

class DatabaseService {
    constructor() {
        this.prisma = new PrismaClient();
    }

    /**
     * Lưu parsed data vào database
     * @param {object} parsedData - Data đã được parse từ DropstabParser
     * @returns {object} Saved project data
     */
    async saveProjectData(parsedData) {
        try {
            // Start transaction
            const result = await this.prisma.$transaction(async (tx) => {
                // 1. Tạo hoặc tìm user (system user)
                let systemUser = await tx.user.findUnique({
                    where: { email: 'system@crawler.com' }
                });

                if (!systemUser) {
                    systemUser = await tx.user.create({
                        data: {
                            email: 'system@crawler.com',
                            name: 'System Crawler',
                            role: 'Admin'
                        }
                    });
                }

                // 2. Tạo Web3Project
                const project = await tx.web3Project.create({
                    data: {
                        ...parsedData.data.web3Project,
                        createdById: systemUser.id,
                        updatedById: systemUser.id
                    }
                });

                // 3. Tạo Socials nếu có
                if (parsedData.data.socials && Object.values(parsedData.data.socials).some(v => v)) {
                    await tx.socials.create({
                        data: {
                            ...parsedData.data.socials,
                            projectId: project.id
                        }
                    });
                }

                // 4. Tạo Tokenomic nếu có
                if (parsedData.data.tokenomic) {
                    await tx.tokenomic.create({
                        data: {
                            ...parsedData.data.tokenomic,
                            projectId: project.id
                        }
                    });
                }

                // 5. Tạo Fundraising nếu có
                if (parsedData.data.fundraising) {
                    const fundraising = await tx.fundraising.create({
                        data: {
                            totalRaised: parsedData.data.fundraising.totalRaised,
                            notableInvestors: parsedData.data.fundraising.notableInvestors,
                            projectId: project.id
                        }
                    });

                    // Tạo funding rounds
                    if (parsedData.data.fundraising.fundingRounds && parsedData.data.fundraising.fundingRounds.length > 0) {
                        await tx.fundingRound.createMany({
                            data: parsedData.data.fundraising.fundingRounds.map(round => ({
                                ...round,
                                fundraisingId: fundraising.id
                            }))
                        });
                    }
                }

                // 6. Tạo CommunityMetrics nếu có
                if (parsedData.data.communityMetrics) {
                    await tx.communityMetrics.create({
                        data: {
                            ...parsedData.data.communityMetrics,
                            projectId: project.id
                        }
                    });
                }

                // 7. Tạo TgeInfo nếu có
                if (parsedData.data.tgeInfo) {
                    await tx.tgeInfo.create({
                        data: {
                            ...parsedData.data.tgeInfo,
                            projectId: project.id
                        }
                    });
                }

                // 8. Tạo CoinPrice record
                if (parsedData.data.priceData) {
                    await tx.coinPrice.create({
                        data: {
                            ...parsedData.data.priceData,
                            projectId: project.id
                        }
                    });
                }

                // 9. Tạo ProjectPerform records
                if (parsedData.data.performance && parsedData.data.performance.length > 0) {
                    await tx.projectPerform.createMany({
                        data: parsedData.data.performance.map(perf => ({
                            ...perf,
                            projectId: project.id
                        }))
                    });
                }

                // 10. Tạo PreMarketPricing nếu có
                if (parsedData.data.preMarketPricing && parsedData.data.preMarketPricing.length > 0) {
                    await tx.preMarketPricing.createMany({
                        data: parsedData.data.preMarketPricing.map(pricing => ({
                            ...pricing,
                            projectId: project.id
                        }))
                    });
                }

                // 11. Tạo Investors và ProjectInvestors
                if (parsedData.data.investors && parsedData.data.investors.length > 0) {
                    for (const investorData of parsedData.data.investors) {
                        // Tìm hoặc tạo investor
                        let investor = await tx.investors.findFirst({
                            where: { name: investorData.name }
                        });

                        if (!investor) {
                            investor = await tx.investors.create({
                                data: {
                                    name: investorData.name,
                                    type: investorData.type,
                                    tier: investorData.tier,
                                    star: investorData.star
                                }
                            });
                        }

                        // Tạo relation
                        await tx.projectInvestors.create({
                            data: {
                                projectId: project.id,
                                investorId: investor.id
                            }
                        });
                    }
                }

                // 12. Tạo Exchanges và ProjectExchanges
                if (parsedData.data.exchanges && parsedData.data.exchanges.length > 0) {
                    for (const exchangeData of parsedData.data.exchanges) {
                        // Tìm hoặc tạo exchange
                        let exchange = await tx.exchanges.findFirst({
                            where: { name: exchangeData.exchangeName }
                        });

                        if (!exchange) {
                            exchange = await tx.exchanges.create({
                                data: {
                                    name: exchangeData.exchangeName,
                                    logoUrl: exchangeData.logoUrl
                                }
                            });
                        }

                        // Tạo relation
                        await tx.projectExchanges.create({
                            data: {
                                projectId: project.id,
                                exchangeId: exchange.id,
                                tradingPairName: exchangeData.tradingPairName,
                                tradingPairUrl: exchangeData.tradingPairUrl,
                                price: exchangeData.price,
                                vol24h: exchangeData.vol24h
                            }
                        });
                    }
                }

                // 13. Tạo ProjectActivities
                if (parsedData.data.activities && parsedData.data.activities.length > 0) {
                    await tx.projectActivities.createMany({
                        data: parsedData.data.activities.map(activity => ({
                            ...activity,
                            projectId: project.id,
                            metadata: activity.metadata || {}
                        }))
                    });
                }

                // 14. Tạo ProjectFaqs nếu có
                if (parsedData.data.faqs && parsedData.data.faqs.length > 0) {
                    await tx.projectFaqs.createMany({
                        data: parsedData.data.faqs.map(faq => ({
                            question: faq.question,
                            answer: faq.answer,
                            projectId: project.id
                        }))
                    });
                }

                // 15. Tạo TokenAllocations nếu có trong tokenomic
                if (parsedData.data.tokenomic && parsedData.data.tokenomic.allocations && parsedData.data.tokenomic.allocations.length > 0) {
                    // Tìm tokenomic record vừa tạo
                    const tokenomic = await tx.tokenomic.findUnique({
                        where: { projectId: project.id }
                    });
                    
                    if (tokenomic) {
                        await tx.tokenAllocation.createMany({
                            data: parsedData.data.tokenomic.allocations.map(allocation => ({
                                name: allocation.name,
                                percent: allocation.percent,
                                vestingSchedule: allocation.vestingSchedule,
                                cliff: allocation.cliff,
                                tokenomicId: tokenomic.id
                            }))
                        });
                    }
                }

                return {
                    project,
                    metadata: parsedData.metadata
                };
            });

            return result;

        } catch (error) {
            console.error('Database save error:', error);
            throw new Error(`Failed to save to database: ${error.message}`);
        }
    }

    /**
     * Tìm project theo symbol
     */
    async findProjectBySymbol(symbol) {
        try {
            return await this.prisma.web3Project.findFirst({
                where: { symbol: symbol },
                include: {
                    socials: true,
                    fundraising: {
                        include: {
                            fundingRounds: true
                        }
                    },
                    tokenomic: {
                        include: {
                            allocations: true
                        }
                    },
                    coinPrices: {
                        orderBy: { recorded_at: 'desc' },
                        take: 10
                    },
                    projectInvestors: {
                        include: {
                            investor: true
                        }
                    },
                    projectExchanges: {
                        include: {
                            exchange: true
                        }
                    },
                    projectActivities: true,
                    communityMetrics: true,
                    tgeInfo: true,
                    preMarketPricing: true
                }
            });
        } catch (error) {
            console.error('Find project error:', error);
            throw new Error(`Failed to find project: ${error.message}`);
        }
    }

    /**
     * Update project data
     */
    async updateProjectData(projectId, parsedData) {
        try {
            return await this.prisma.$transaction(async (tx) => {
                // Update main project
                const project = await tx.web3Project.update({
                    where: { id: projectId },
                    data: {
                        ...parsedData.data.web3Project,
                        updatedAt: new Date()
                    }
                });

                // Update price data
                if (parsedData.data.priceData) {
                    await tx.coinPrice.create({
                        data: {
                            ...parsedData.data.priceData,
                            projectId: project.id
                        }
                    });
                }

                // Update performance data
                if (parsedData.data.performance && parsedData.data.performance.length > 0) {
                    // Delete old performance data
                    await tx.projectPerform.deleteMany({
                        where: { projectId: project.id }
                    });

                    // Create new performance data
                    await tx.projectPerform.createMany({
                        data: parsedData.data.performance.map(perf => ({
                            ...perf,
                            projectId: project.id
                        }))
                    });
                }

                return project;
            });
        } catch (error) {
            console.error('Update project error:', error);
            throw new Error(`Failed to update project: ${error.message}`);
        }
    }

    /**
     * Get all projects
     */
    async getAllProjects() {
        try {
            return await this.prisma.web3Project.findMany({
                include: {
                    socials: true,
                    coinPrices: {
                        orderBy: { recorded_at: 'desc' },
                        take: 1
                    }
                },
                orderBy: { updatedAt: 'desc' }
            });
        } catch (error) {
            console.error('Get all projects error:', error);
            throw new Error(`Failed to get projects: ${error.message}`);
        }
    }

    /**
     * Đóng kết nối database
     */
    async disconnect() {
        await this.prisma.$disconnect();
    }
}

module.exports = DatabaseService;
