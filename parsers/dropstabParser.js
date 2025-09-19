const cheerio = require("cheerio");

/**
 * Parser cho HTML từ DropsTab.com
 * Extract thông tin về crypto project và map vào Prisma schema
 */
class DropstabParser {
  constructor() {
    this.baseUrl = "https://dropstab.com";
  }

  /**
   * Parse HTML từ DropsTab và extract toàn bộ thông tin
   * @param {string} html - HTML content
   * @returns {object} Parsed data mapped to Prisma schema
   */
  parseProjectData(html) {
    const $ = cheerio.load(html);

    try {
      // Extract JSON data từ __NEXT_DATA__ script
      const nextDataScript = $("#__NEXT_DATA__").text();
      const nextData = JSON.parse(nextDataScript);
      const coin = nextData.props.pageProps.coin;
      const exchanges = nextData.props.pageProps.exchanges;
      const activities = nextData.props.pageProps.activities;
      const fundraising = coin.fundraising;

      // Main project data
      const projectData = this.extractProjectData(coin, $);

      // Related data
      const socialsData = this.extractSocials(coin.links);
      const fundraisingData = this.extractFundraising(fundraising);
      const tokenomicData = this.extractTokenomic(coin);
      const exchangesData = this.extractExchanges(exchanges);
      const activitiesData = this.extractActivities(activities);
      const investorsData = this.extractInvestors(coin.investors);
      const performanceData = this.extractPerformance(coin);
      const priceData = this.extractPriceData(coin);

      return {
        data: {
          project: projectData,
          socials: socialsData,
          fundraising: fundraisingData,
          tokenomic: tokenomicData,
          exchanges: exchangesData,
          activities: activitiesData,
          investors: investorsData,
          performance: performanceData,
          priceData: priceData,
        },
        metadata: {
          source: "dropstab.com",
          crawledAt: new Date().toISOString(),
          originalUrl: coin.slug
            ? `https://dropstab.com/coins/${coin.slug}`
            : null,
        },
      };
    } catch (error) {
      console.error("Error parsing DropsTab HTML:", error);
      throw new Error(`Failed to parse DropsTab data: ${error.message}`);
    }
  }

  /**
   * Extract main project information
   */
  extractProjectData(coin, $) {
    // Map DropsTab category to our enum
    const categoryMapping = {
      blockchain: "Layer1",
      defi: "DeFi",
      nft: "NFT",
      gamefi: "GameFi",
      dao: "DAO",
      tool: "Tool",
      layer2: "Layer2",
    };

    // Extract category from tags
    const mainCategory = coin.mainTag?.slug || "blockchain";
    const category = categoryMapping[mainCategory] || "Others";

    // Extract chain information
    const chain = this.extractChain(coin);

    return {
      name: coin.name || "Unknown Project",
      symbol: coin.symbol || null,
      description: coin.description || "",
      website: this.extractWebsiteUrl(coin.links),
      category: category,
      chain: chain,
      launchStatus: coin.isTrading ? "Mainnet" : "NotLaunched",
      isPublished: true,
      isDeleted: false,
    };
  }

  /**
   * Extract chain information từ data
   */
  extractChain(coin) {
    // Mapping common chains
    const chainMapping = {
      ethereum: "Ethereum",
      solana: "Solana",
      bnb: "BNB",
      polygon: "Polygon",
      arbitrum: "Arbitrum",
      optimism: "Optimism",
      avalanche: "Avalanche",
      fantom: "Fantom",
      cardano: "Cardano",
      polkadot: "Polkadot",
      cosmos: "Cosmos",
      near: "Near",
      algorand: "Algorand",
      tezos: "Tezos",
      aptos: "Aptos",
      sui: "Sui",
      base: "Base",
      linea: "Linea",
      scroll: "Scroll",
      mantle: "Mantle",
      zksync: "zkSync",
      starknet: "Starknet",
    };

    // Try to detect chain from contracts or other data
    if (coin.contracts && coin.contracts.length > 0) {
      // Logic to detect chain from contract addresses
      // For now, default to Ethereum
      return "Ethereum";
    }

    return "Other";
  }

  /**
   * Extract social links
   */
  extractSocials(links) {
    if (!links || !Array.isArray(links)) return null;

    const socials = {
      twitter: null,
      discord: null,
      telegram: null,
      medium: null,
      github: null,
    };

    links.forEach((link) => {
      const url = link.link || "";
      const type = link.type || "";

      switch (type.toUpperCase()) {
        case "TWITTER":
          socials.twitter = url;
          break;
        case "DISCORD":
          socials.discord = url;
          break;
        case "TELEGRAM_CHAT":
        case "TELEGRAM":
          socials.telegram = url;
          break;
        case "MEDIUM":
          socials.medium = url;
          break;
        case "GITHUB":
          socials.github = url;
          break;
      }
    });

    return socials;
  }

  /**
   * Extract fundraising information
   */
  extractFundraising(fundraising) {
    if (!fundraising) return null;

    const fundingRounds = [];

    if (fundraising.sales && Array.isArray(fundraising.sales)) {
      fundraising.sales.forEach((sale) => {
        if (sale.raised && sale.raised > 0) {
          fundingRounds.push({
            roundName: sale.name || "Unknown Round",
            date: new Date(sale.endDate || sale.startDate || Date.now()),
            amount: sale.raised,
            investors: sale.investors
              ? sale.investors.map((inv) => inv.name)
              : [],
            tokenPrice: sale.price || null,
          });
        }
      });
    }

    // Extract notable investors
    const notableInvestors = [];
    if (
      fundraising.ventureCapitals &&
      Array.isArray(fundraising.ventureCapitals)
    ) {
      notableInvestors.push(
        ...fundraising.ventureCapitals.map((vc) => vc.name)
      );
    }

    return {
      totalRaised: fundraising.totalRaised || null,
      notableInvestors: notableInvestors,
      fundingRounds: fundingRounds,
    };
  }

  /**
   * Extract tokenomic information
   */
  extractTokenomic(coin) {
    if (!coin.symbol) return null;

    return {
      tokenName: coin.name || "",
      tokenSymbol: coin.symbol || "",
      tokenType: "Utility", // Default, có thể customize
      totalSupply: coin.totalSupply || 0,
      circulatingSupply: coin.circulatingSupply || null,
      tokenContract:
        coin.contracts && coin.contracts.length > 0
          ? coin.contracts[0].address
          : null,
      allocations: [], // Sẽ cần parse thêm nếu có data
    };
  }

  /**
   * Extract exchange information
   */
  extractExchanges(exchangesData) {
    if (!exchangesData || !exchangesData.exchanges) return [];

    return exchangesData.exchanges.map((exchange) => ({
      exchangeName: exchange.exchangeName || "",
      exchangeSlug: exchange.exchangeSlug || "",
      tradingPairName: exchange.base || "",
      tradingPairUrl: exchange.link || null,
      price: parseFloat(exchange.price?.USD || 0),
      vol24h: exchange.volume24h || null,
      logoUrl: exchange.exchangeImage || null,
    }));
  }

  /**
   * Extract activities information
   */
  extractActivities(activitiesData) {
    if (!activitiesData || !activitiesData.content) return [];

    return activitiesData.content.map((activity) => ({
      title: activity.titleProject?.name || "Unknown Activity",
      url: activity.participationLink || null,
      description: activity.about || null,
      startDate: activity.activityFrom ? new Date(activity.activityFrom) : null,
      endDate: activity.activityTo ? new Date(activity.activityTo) : null,
      ecosystem:
        activity.ecosystem && activity.ecosystem.length > 0
          ? activity.ecosystem[0].displayName
          : null,
      totalFundsRaised: activity.titleProject?.fundsRaised || null,
      metadata: {
        score: activity.score,
        status: activity.status,
        activityType: activity.activityType?.name,
        tags: activity.tags || [],
      },
    }));
  }

  /**
   * Extract investors information
   */
  extractInvestors(investors) {
    if (!investors || !Array.isArray(investors)) return [];

    return investors.map((investor) => ({
      name: investor.name || "",
      type: investor.ventureType || investor.type || "Unknown",
      tier: this.mapTier(investor.tier),
      star: this.mapStar(investor.rating),
      logoUrl: investor.logo || investor.image || null,
      links: investor.links || [],
    }));
  }

  /**
   * Extract performance data
   */
  extractPerformance(coin) {
    if (!coin.change) return [];

    const performances = [];
    const baseAssets = ["USD", "BTC", "ETH"];

    baseAssets.forEach((asset) => {
      if (coin.change["1H"] && coin.change["1H"][asset] !== null) {
        performances.push({
          baseAsset: asset,
          h1: coin.change["1H"][asset],
          h24: coin.change["1D"] ? coin.change["1D"][asset] : null,
          d7: coin.change["1W"] ? coin.change["1W"][asset] : null,
          mo1: coin.change["1M"] ? coin.change["1M"][asset] : null,
          mo3: coin.change["3M"] ? coin.change["3M"][asset] : null,
          y1: coin.change["1Y"] ? coin.change["1Y"][asset] : null,
        });
      }
    });

    return performances;
  }

  /**
   * Extract price data
   */
  extractPriceData(coin) {
    if (!coin.price) return null;

    return {
      price: parseFloat(coin.price.USD || 0),
      change_1h:
        coin.change && coin.change["1H"] ? coin.change["1H"].USD : null,
      change_24h:
        coin.change && coin.change["1D"] ? coin.change["1D"].USD : null,
      volume_24h:
        coin.volume && coin.volume["1D"] ? coin.volume["1D"].USD : null,
      market_cap: parseFloat(coin.marketCap?.USD || 0),
      recorded_at: new Date(),
    };
  }

  /**
   * Extract website URL from links
   */
  extractWebsiteUrl(links) {
    if (!links || !Array.isArray(links)) return null;

    const websiteLink = links.find((link) => link.type === "WEBSITE");
    return websiteLink ? websiteLink.link : null;
  }

  /**
   * Map tier string to enum
   */
  mapTier(tierString) {
    if (!tierString) return "NotRated";

    const tierMap = {
      "Tier 1": "Tier1",
      "Tier 2": "Tier2",
      "Tier 3": "Tier3",
    };

    return tierMap[tierString] || "NotRated";
  }

  /**
   * Map rating number to star enum
   */
  mapStar(rating) {
    if (!rating || rating === 0) return "One";

    switch (rating) {
      case 1:
        return "One";
      case 2:
        return "Two";
      case 3:
        return "Three";
      default:
        return "One";
    }
  }

  /**
   * Extract community metrics từ HTML hoặc JSON data
   */
  extractCommunityMetrics(coin, $) {
    // Extract từ tweetscout data nếu có
    const tweetscout = coin.tweetscout;

    return {
      twitterFollowers: tweetscout?.influencers?.[0]?.followersCount || null,
      discordMembers: null, // Không có trong data mẫu
      telegramMembers: null, // Không có trong data mẫu
      githubStars: null, // Không có trong data mẫu
    };
  }

  /**
   * Extract team members từ HTML (nếu có)
   */
  extractTeamMembers($) {
    const teamMembers = [];

    // DropsTab thường không có team info trên coin page
    // Có thể cần crawl từ trang khác hoặc API khác

    return teamMembers;
  }

  /**
   * Extract audit information
   */
  extractAudits(coin) {
    const audits = [];

    // Check certik data
    if (coin.certikData) {
      audits.push({
        auditor: "Certik",
        reportLink: coin.certikData.certikProjectPage || null,
        auditDate: null, // Không có trong data
        score: coin.certikData.certikScore || null,
      });
    }

    return audits;
  }

  /**
   * Extract TGE (Token Generation Event) info
   */
  extractTgeInfo(coin) {
    return {
      tgeDate: coin.tradingStartTime ? new Date(coin.tradingStartTime) : null,
      tgeExchange: null, // Không có trong data mẫu
      initialMarketcap: coin.marketCap ? parseFloat(coin.marketCap.USD) : null,
    };
  }

  /**
   * Extract pre-market pricing data
   */
  extractPreMarketPricing(coin) {
    const preMarketData = [];

    // DropsTab có pre-market data
    if (coin.premarket) {
      preMarketData.push({
        platform: "DropsTab",
        lastPrice: parseFloat(coin.price?.USD || 0),
        totalVol:
          coin.volume && coin.volume["1D"] ? coin.volume["1D"].USD : null,
        vol24h: coin.volume && coin.volume["1D"] ? coin.volume["1D"].USD : null,
        change24h:
          coin.change && coin.change["1D"] ? coin.change["1D"].USD : null,
      });
    }

    return preMarketData;
  }

  /**
   * Extract FAQ information từ coin data
   */
  extractFaqs(coin, $) {
    const faqs = [];
    
    // Kiểm tra trong coin data có newDescriptionQuestions không
    if (coin.newDescriptionQuestions && Array.isArray(coin.newDescriptionQuestions)) {
      coin.newDescriptionQuestions.forEach(faqItem => {
        if (faqItem.answer) {
          // Parse markdown answer để extract questions và answers
          const answer = faqItem.answer;
          const sections = answer.split('## ').filter(section => section.trim());
          
          sections.forEach(section => {
            const lines = section.trim().split('\n');
            if (lines.length >= 2) {
              const question = lines[0].replace(/\?+$/, '').trim() + '?'; // Đảm bảo có 1 dấu ?
              const answer = lines.slice(1).join('\n').trim()
                .replace(/^\s*/, '') // Loại bỏ whitespace đầu
                .replace(/\*\*(.*?)\*\*/g, '$1') // Loại bỏ markdown bold
                .replace(/\n\s*\n/g, '\n') // Loại bỏ empty lines
                .trim();
              
              if (question && answer) {
                faqs.push({
                  question: question,
                  answer: answer
                });
              }
            }
          });
        }
      });
    }
    
    // Fallback: Kiểm tra trong coin.faqs (format cũ)
    if (faqs.length === 0 && coin.faqs && Array.isArray(coin.faqs)) {
      coin.faqs.forEach(faq => {
        faqs.push({
          question: faq.question || "",
          answer: faq.answer || ""
        });
      });
    }
    
    // Nếu vẫn không có, thử extract từ HTML
    if (faqs.length === 0) {
      const faqSections = $('[data-testid*="faq"], .faq-section, .faq-item, .accordion-item');
      
      faqSections.each((index, element) => {
        const $element = $(element);
        const question = $element.find('.faq-question, .accordion-header, h3, h4').first().text().trim();
        const answer = $element.find('.faq-answer, .accordion-content, .faq-content, p').first().text().trim();
        
        if (question && answer) {
          faqs.push({
            question: question,
            answer: answer
          });
        }
      });
    }
    
    return faqs;
  }

  /**
   * Parse toàn bộ data và format cho Prisma
   */
  parseForPrisma(html) {
    const $ = cheerio.load(html);
    
    try {
        // Extract JSON data từ __NEXT_DATA__ script
        const nextDataScript = $('#__NEXT_DATA__').text();
        const nextData = JSON.parse(nextDataScript);
        const coin = nextData.props.pageProps.coin;
        
        const parsedData = this.parseProjectData(html);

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
                performance: parsedData.data.performance,
                priceData: parsedData.data.priceData,
                communityMetrics: this.extractCommunityMetrics(coin, null),
                tgeInfo: this.extractTgeInfo(coin),
                preMarketPricing: this.extractPreMarketPricing(coin),
                faqs: this.extractFaqs(coin, $) // Thêm FAQ extraction
            },

            // Metadata
            metadata: parsedData.metadata,
        };
    } catch (error) {
        console.error('Error in parseForPrisma:', error);
        throw new Error(`Failed to parse for Prisma: ${error.message}`);
    }
  }
}

module.exports = DropstabParser;
