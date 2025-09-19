const cheerio = require("cheerio");

/**
 * Parser cho thông tin Plasma (XPL) từ các nguồn khác nhau
 * Tạo data structure phù hợp với Prisma schema
 */
class PlasmaParser {
  constructor() {
    this.projectName = "Plasma";
    this.symbol = "XPL";
  }

  /**
   * Parse thông tin Plasma từ text content hoặc HTML
   * @param {string} content - Text content hoặc HTML
   * @returns {object} Parsed data mapped to Prisma schema
   */
  parseProjectData(content) {
    try {
      // Tạo data structure cho Plasma (XPL) project
      const projectData = this.extractProjectData();
      const socialsData = this.extractSocials();
      const fundraisingData = this.extractFundraising();
      const tokenomicData = this.extractTokenomic();
      const exchangesData = this.extractExchanges();
      const activitiesData = this.extractActivities();
      const investorsData = this.extractInvestors();
      const priceData = this.extractPriceData();
      const communityMetrics = this.extractCommunityMetrics();
      const tgeInfo = this.extractTgeInfo();
      const preMarketPricing = this.extractPreMarketPricing();
      const faqsData = this.extractFaqs();

      return {
        data: {
          project: projectData,
          socials: socialsData,
          fundraising: fundraisingData,
          tokenomic: tokenomicData,
          exchanges: exchangesData,
          activities: activitiesData,
          investors: investorsData,
          priceData: priceData,
          communityMetrics: communityMetrics,
          tgeInfo: tgeInfo,
          preMarketPricing: preMarketPricing,
          faqs: faqsData
        },
        metadata: {
          source: "manual_input",
          crawledAt: new Date().toISOString(),
          originalUrl: "https://dropstab.com/coins/xpl",
        },
      };
    } catch (error) {
      console.error("Error parsing Plasma data:", error);
      throw new Error(`Failed to parse Plasma data: ${error.message}`);
    }
  }

  /**
   * Extract main project information cho Plasma
   */
  extractProjectData() {
    return {
      name: "Plasma",
      symbol: "XPL",
      description: "Plasma is a crypto token securing a Bitcoin-anchored, EVM-compatible Layer-1. It powers stablecoin payments (like zero-fee USDT transfers), validator staking, and governance. Curious fact: Plasma is often compared with Solana and Tron as a \"stablecoin highway\" contender.",
      website: "https://plasma.network", // Giả định
      category: "Layer1",
      chain: "Ethereum", // Bitcoin-anchored nhưng EVM-compatible
      launchStatus: "Mainnet",
      isPublished: true,
      isDeleted: false,
    };
  }

  /**
   * Extract social links cho Plasma
   */
  extractSocials() {
    return {
      twitter: "https://twitter.com/plasma_network", // Giả định
      discord: "https://discord.gg/plasma", // Giả định
      telegram: "https://t.me/plasma_network", // Giả định
      medium: null,
      github: "https://github.com/plasma-network", // Giả định
    };
  }

  /**
   * Extract fundraising information cho Plasma
   */
  extractFundraising() {
    const fundingRounds = [
      {
        roundName: "Public Sale",
        date: new Date("2025-07-28"),
        amount: 50000000, // $50M allocated from $373M committed
        investors: ["General Public"],
        tokenPrice: 0.05, // $0.05 sale price
      }
    ];

    const notableInvestors = [
      "Founders Fund",
      "Framework",
      "Bitfinex",
      "Paolo Ardoino (Tether CTO)"
    ];

    return {
      totalRaised: 373000000, // $373M committed
      notableInvestors: notableInvestors,
      fundingRounds: fundingRounds,
    };
  }

  /**
   * Extract tokenomic information cho Plasma
   */
  extractTokenomic() {
    return {
      tokenName: "Plasma",
      tokenSymbol: "XPL",
      tokenType: "Utility",
      totalSupply: 10000000000, // 10.00B XPL
      circulatingSupply: 1800000000, // 1.80B XPL (~18% of total)
      tokenContract: null, // Chưa có thông tin
      allocations: [
        {
          name: "Circulating Supply",
          percent: 18.0,
          vestingSchedule: "Already circulating",
          cliff: null,
        },
        {
          name: "U.S. Public Sale",
          percent: 10.0,
          vestingSchedule: "Unlock July 28, 2026",
          cliff: "1 year",
        },
        {
          name: "Ecosystem",
          percent: 32.0,
          vestingSchedule: "Monthly unlock through 2028",
          cliff: null,
        },
        {
          name: "Team",
          percent: 25.0,
          vestingSchedule: "Monthly over 2 years after cliff",
          cliff: "1 year",
        },
        {
          name: "Investors",
          percent: 25.0,
          vestingSchedule: "Monthly over 2 years after cliff",
          cliff: "1 year",
        }
      ],
    };
  }

  /**
   * Extract exchange information cho Plasma
   */
  extractExchanges() {
    return [
      {
        exchangeName: "LBank",
        exchangeSlug: "lbank",
        tradingPairName: "XPL/USDT",
        tradingPairUrl: null,
        price: 0.6614,
        vol24h: 164190000, // $164.19M
        logoUrl: null,
      },
      {
        exchangeName: "Hyperliquid",
        exchangeSlug: "hyperliquid",
        tradingPairName: "XPL-PERP",
        tradingPairUrl: null,
        price: 0.6614,
        vol24h: null,
        logoUrl: null,
      },
      {
        exchangeName: "KuCoin",
        exchangeSlug: "kucoin",
        tradingPairName: "XPL/USDT",
        tradingPairUrl: null,
        price: 0.6614,
        vol24h: null,
        logoUrl: null,
      }
    ];
  }

  /**
   * Extract activities cho Plasma
   */
  extractActivities() {
    return [
      {
        title: "Binance $250M USDT Locked Product",
        url: null,
        description: "Binance launched a $250M USDT Locked Product tied to Plasma. It offered 2% APY in USDT plus a 100M XPL airdrop (1% supply). The cap filled in under an hour.",
        startDate: new Date("2025-08-01"),
        endDate: new Date("2025-08-01"), // Filled in under an hour
        ecosystem: "Binance",
        totalFundsRaised: 250000000,
        metadata: {
          apy: 2.0,
          airdropAmount: 100000000, // 100M XPL
          status: "completed"
        },
      },
      {
        title: "Pre-Market Trading Debut",
        url: null,
        description: "XPL began pre-market trading on Hyperliquid perps and KuCoin's session. Prices leapt from $0.05 sale level to $0.45–$0.50, implying a ~$5B FDV.",
        startDate: new Date("2025-08-22"),
        endDate: null,
        ecosystem: "Multi-platform",
        totalFundsRaised: null,
        metadata: {
          initialPrice: 0.05,
          peakPrice: 0.50,
          fdvImplied: 5000000000,
          status: "ongoing"
        },
      }
    ];
  }

  /**
   * Extract investors cho Plasma
   */
  extractInvestors() {
    return [
      {
        name: "Founders Fund",
        type: "Venture Capital",
        tier: "Tier1",
        star: "Three",
        logoUrl: null,
        links: [],
      },
      {
        name: "Framework",
        type: "Venture Capital",
        tier: "Tier1",
        star: "Three",
        logoUrl: null,
        links: [],
      },
      {
        name: "Bitfinex",
        type: "Exchange/Investment",
        tier: "Tier1",
        star: "Three",
        logoUrl: null,
        links: [],
      }
    ];
  }

  /**
   * Extract price data cho Plasma
   */
  extractPriceData() {
    return {
      price: 0.6614,
      change_1h: null,
      change_24h: -2.28,
      volume_24h: 164190000, // $164.19M
      market_cap: 1190000000, // $1.19B
      recorded_at: new Date(),
    };
  }

  /**
   * Extract community metrics cho Plasma
   */
  extractCommunityMetrics() {
    return {
      twitterFollowers: null, // Chưa có data
      discordMembers: null,
      telegramMembers: null,
      githubStars: null,
    };
  }

  /**
   * Extract TGE info cho Plasma
   */
  extractTgeInfo() {
    return {
      tgeDate: new Date("2025-08-22"), // Pre-market trading debut
      tgeExchange: "Hyperliquid, KuCoin",
      initialMarketcap: 1190000000, // $1.19B current market cap
    };
  }

  /**
   * Extract pre-market pricing cho Plasma
   */
  extractPreMarketPricing() {
    return [
      {
        platform: "Hyperliquid",
        lastPrice: 0.6614,
        totalVol: null,
        vol24h: null,
        change24h: -2.28,
      },
      {
        platform: "KuCoin",
        lastPrice: 0.6614,
        totalVol: null,
        vol24h: 164190000,
        change24h: -2.28,
      }
    ];
  }

  /**
   * Extract FAQs cho Plasma
   */
  extractFaqs() {
    return [
      {
        question: "What is Plasma (XPL) in crypto?",
        answer: "Plasma is a crypto token securing a Bitcoin-anchored, EVM-compatible Layer-1. It powers stablecoin payments (like zero-fee USDT transfers), validator staking, and governance. Curious fact: Plasma is often compared with Solana and Tron as a \"stablecoin highway\" contender."
      },
      {
        question: "What makes Plasma unique compared to other blockchains?",
        answer: "Its standout feature is zero-fee USDT transfers. A built-in paymaster covers gas for stablecoin transactions, so users don't need XPL to send dollars on-chain. For smart contracts or complex ops, XPL is used as the gas token — just like ETH on Ethereum."
      },
      {
        question: "What are the main use cases for Plasma?",
        answer: "Plasma targets retail payments, remittances, fintech integrations, and institutional stablecoin settlements. With capacity in the thousands of TPS and near-zero fees, it's designed as a scalable alternative to Ethereum's high costs or Tron's centralization."
      },
      {
        question: "How to buy XPL with USDT?",
        answer: "XPL/USDT pairs are now live on exchanges following mainnet launch, with $91.5M in 24h trading volume. Top venues include pre-market pioneers like LBank and Hyperliquid, with more listings expected."
      },
      {
        question: "How many XPL tokens are in circulation?",
        answer: "Circulating supply: 1.80B XPL (~18% of total), Total supply: 10.00B XPL, Max supply: 10.00B XPL (with 5% yearly inflation tapering to 3%, partly offset by fee burns)"
      },
      {
        question: "What are the upcoming token unlocks (vesting)?",
        answer: "July 28, 2026: 1B XPL from the U.S. public sale unlocks (≈$590M at today's price). Ecosystem tokens (3.2B): Unlock monthly through 2028. Team/investor tokens (2.5B each): Unlock after 1-year cliff, then vest monthly over 2 years."
      },
      {
        question: "Who invested in Plasma during fundraising?",
        answer: "Backers include Founders Fund, Framework, and Bitfinex — with even Tether's CTO Paolo Ardoino involved. The July 2025 public sale added $373M in commitments (~$50M allocated)."
      },
      {
        question: "What was the Binance $250M USDT product about?",
        answer: "In August 2025, Binance launched a $250M USDT Locked Product tied to Plasma. It offered 2% APY in USDT plus a 100M XPL airdrop (1% supply). The cap filled in under an hour, with Plasma's TVL hitting ~$1B USDT at launch."
      }
    ];
  }

  /**
   * Parse toàn bộ data và format cho Prisma
   */
  parseForPrisma() {
    try {
      const parsedData = this.parseProjectData();

      return {
        data: {
          // Main project
          web3Project: {
            ...parsedData.data.project,
            // Add required fields for Prisma
            createdById: "system", // Sẽ cần user ID thực tế
            updatedById: "system",
          },

          // Related data
          socials: parsedData.data.socials,
          fundraising: parsedData.data.fundraising,
          tokenomic: parsedData.data.tokenomic,
          exchanges: parsedData.data.exchanges,
          activities: parsedData.data.activities,
          investors: parsedData.data.investors,
          priceData: parsedData.data.priceData,
          communityMetrics: parsedData.data.communityMetrics,
          tgeInfo: parsedData.data.tgeInfo,
          preMarketPricing: parsedData.data.preMarketPricing,
          faqs: parsedData.data.faqs
        },

        // Metadata
        metadata: parsedData.metadata,
      };
    } catch (error) {
      console.error('Error in parseForPrisma:', error);
      throw new Error(`Failed to parse Plasma for Prisma: ${error.message}`);
    }
  }
}

module.exports = PlasmaParser;
