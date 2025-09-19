const fs = require('fs-extra');
const path = require('path');
const DropstabParser = require('./parsers/dropstabParser');
const PlasmaParser = require('./parsers/plasmaParser');
const DatabaseService = require('./services/databaseService');

async function testParser() {
    try {
        // Gửi request POST tới API crawl4ai.6h30.xyz/crawl với payload và headers như curl mẫu
        const axios = require('axios');
        const req = await axios.post(
            'https://crawl4ai.6h30.xyz/crawl',
            {
                urls: [
                    "https://dropstab.com/coins/linea"
                ],
                crawler_config: {
                    type: "CrawlerRunConfig",
                    params: {
                        scraping_strategy: {
                            type: "WebScrapingStrategy",
                            params: {}
                        },
                        exclude_social_media_domains: [
                            "facebook.com",
                            "twitter.com",
                            "x.com",
                            "linkedin.com",
                            "instagram.com",
                            "pinterest.com",
                            "tiktok.com",
                            "snapchat.com",
                            "reddit.com"
                        ],
                        stream: true
                    }
                }
            },
        );

        const crawlResults = req.data;
        if (!crawlResults || !crawlResults.results || crawlResults.results.length === 0) {
            throw new Error('No results returned from Crawl4AI service');
        }

        const crawlResult = crawlResults.results[0];
        const html = crawlResult.html;
        // save html to file
        await fs.writeFile('html/dropstab_com.html', html);
        console.log(`📏 File size: ${(html.length / 1024).toFixed(2)} KB\n`);

        // Parse data
        const parser = new DropstabParser();
        const parsedData = parser.parseForPrisma(html);

        // Display results
        console.log('🎯 PARSED DATA SUMMARY:');
        console.log('=' .repeat(50));
        
        console.log('📊 PROJECT INFO:');
        console.log(`   Name: ${parsedData.data.web3Project.name}`);
        console.log(`   Symbol: ${parsedData.data.web3Project.symbol}`);
        console.log(`   Category: ${parsedData.data.web3Project.category}`);
        console.log(`   Chain: ${parsedData.data.web3Project.chain}`);
        console.log(`   Launch Status: ${parsedData.data.web3Project.launchStatus}`);
        console.log(`   Website: ${parsedData.data.web3Project.website || 'N/A'}\n`);

        console.log('🔗 SOCIALS:');
        if (parsedData.data.socials) {
            console.log(`   Twitter: ${parsedData.data.socials.twitter || 'N/A'}`);
            console.log(`   Discord: ${parsedData.data.socials.discord || 'N/A'}`);
            console.log(`   Telegram: ${parsedData.data.socials.telegram || 'N/A'}\n`);
        } else {
            console.log('   No social links found\n');
        }

        console.log('💰 TOKENOMIC:');
        if (parsedData.data.tokenomic) {
            console.log(`   Token Name: ${parsedData.data.tokenomic.tokenName}`);
            console.log(`   Token Symbol: ${parsedData.data.tokenomic.tokenSymbol}`);
            console.log(`   Total Supply: ${parsedData.data.tokenomic.totalSupply.toLocaleString()}`);
            console.log(`   Circulating Supply: ${parsedData.data.tokenomic.circulatingSupply?.toLocaleString() || 'N/A'}\n`);
        } else {
            console.log('   No tokenomic data found\n');
        }

        console.log('💸 FUNDRAISING:');
        if (parsedData.data.fundraising) {
            console.log(`   Total Raised: $${parsedData.data.fundraising.totalRaised?.toLocaleString() || 'N/A'}`);
            console.log(`   Notable Investors: ${parsedData.data.fundraising.notableInvestors.length} investors`);
            console.log(`   Funding Rounds: ${parsedData.data.fundraising.fundingRounds.length} rounds\n`);
        } else {
            console.log('   No fundraising data found\n');
        }

        console.log('📈 PRICE DATA:');
        if (parsedData.data.priceData) {
            console.log(`   Current Price: $${parsedData.data.priceData.price}`);
            console.log(`   24h Change: ${parsedData.data.priceData.change_24h?.toFixed(2) || 'N/A'}%`);
            console.log(`   Market Cap: $${parsedData.data.priceData.market_cap?.toLocaleString() || 'N/A'}`);
            console.log(`   24h Volume: $${parsedData.data.priceData.volume_24h?.toLocaleString() || 'N/A'}\n`);
        } else {
            console.log('   No price data found\n');
        }

        console.log('🏪 EXCHANGES:');
        console.log(`   Total Exchanges: ${parsedData.data.exchanges.length}`);
        parsedData.data.exchanges.slice(0, 3).forEach(exchange => {
            console.log(`   - ${exchange.exchangeName}: ${exchange.tradingPairName} ($${exchange.price})`);
        });
        if (parsedData.data.exchanges.length > 3) {
            console.log(`   ... and ${parsedData.data.exchanges.length - 3} more\n`);
        } else {
            console.log('');
        }

        console.log('🏗️ INVESTORS:');
        console.log(`   Total Investors: ${parsedData.data.investors.length}`);
        parsedData.data.investors.slice(0, 5).forEach(investor => {
            console.log(`   - ${investor.name} (${investor.tier})`);
        });
        if (parsedData.data.investors.length > 5) {
            console.log(`   ... and ${parsedData.data.investors.length - 5} more\n`);
        } else {
            console.log('');
        }

        console.log('🎯 ACTIVITIES:');
        console.log(`   Total Activities: ${parsedData.data.activities.length}`);
        parsedData.data.activities.forEach(activity => {
            console.log(`   - ${activity.title}`);
        });
        console.log('');

        console.log('✅ PARSING COMPLETED SUCCESSFULLY!');
        console.log(`📊 Total data points extracted: ${Object.keys(parsedData.data).length}`);

        // Save parsed data to JSON for inspection
        const outputFile = 'data/parsed_data_sample.json';
        await fs.writeFile(outputFile, JSON.stringify(parsedData, null, 2));
        console.log(`💾 Parsed data saved to: ${outputFile}`);

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Stack:', error.stack);
    }
}

/**
 * Function để lưu thông tin Plasma (XPL) vào database
 */
async function savePlasmaData() {
    // Kiểm tra DATABASE_URL trước khi khởi tạo database service
    if (!process.env.DATABASE_URL) {
        console.log('⚠️  DATABASE_URL not configured. Running in test mode without database save.');
        console.log('   To save to database, please configure DATABASE_URL in environment variables.\n');
        
        // Chỉ parse và hiển thị data mà không lưu vào database
        const plasmaParser = new PlasmaParser();
        const parsedData = plasmaParser.parseForPrisma();
        
        console.log('📊 PLASMA PROJECT INFO (TEST MODE):');
        console.log(`   Name: ${parsedData.data.web3Project.name}`);
        console.log(`   Symbol: ${parsedData.data.web3Project.symbol}`);
        console.log(`   Category: ${parsedData.data.web3Project.category}`);
        console.log(`   Chain: ${parsedData.data.web3Project.chain}`);
        console.log(`   Launch Status: ${parsedData.data.web3Project.launchStatus}`);
        console.log(`   Website: ${parsedData.data.web3Project.website || 'N/A'}\n`);

        // Save parsed data to JSON for inspection
        const outputFile = 'data/plasma_parsed_data.json';
        await fs.writeFile(outputFile, JSON.stringify(parsedData, null, 2));
        console.log(`💾 Plasma parsed data saved to: ${outputFile}`);

        console.log('\n🎯 SUMMARY (TEST MODE):');
        console.log(`   💰 Tokenomic: Total Supply ${parsedData.data.tokenomic.totalSupply.toLocaleString()}, Circulating ${parsedData.data.tokenomic.circulatingSupply.toLocaleString()}`);
        console.log(`   💸 Fundraising: Total Raised $${parsedData.data.fundraising.totalRaised.toLocaleString()}`);
        console.log(`   📈 Price: $${parsedData.data.priceData.price} (${parsedData.data.priceData.change_24h}% 24h)`);
        console.log(`   🏪 Exchanges: ${parsedData.data.exchanges.length} exchanges`);
        console.log(`   🏗️  Investors: ${parsedData.data.investors.length} investors`);
        console.log(`   ❓ FAQs: ${parsedData.data.faqs.length} questions`);
        console.log(`   🎯 Activities: ${parsedData.data.activities.length} activities`);
        
        return;
    }
    
    const dbService = new DatabaseService();
    
    try {
        console.log('🚀 STARTING PLASMA (XPL) DATA SAVE...');
        console.log('=' .repeat(50));

        // Tạo PlasmaParser và parse data
        const plasmaParser = new PlasmaParser();
        const parsedData = plasmaParser.parseForPrisma();

        console.log('📊 PLASMA PROJECT INFO:');
        console.log(`   Name: ${parsedData.data.web3Project.name}`);
        console.log(`   Symbol: ${parsedData.data.web3Project.symbol}`);
        console.log(`   Category: ${parsedData.data.web3Project.category}`);
        console.log(`   Chain: ${parsedData.data.web3Project.chain}`);
        console.log(`   Launch Status: ${parsedData.data.web3Project.launchStatus}`);
        console.log(`   Website: ${parsedData.data.web3Project.website || 'N/A'}\n`);

        // Kiểm tra xem project đã tồn tại chưa
        const existingProject = await dbService.findProjectBySymbol('XPL');
        
        if (existingProject) {
            console.log('⚠️  Project XPL already exists in database');
            console.log(`   Existing Project ID: ${existingProject.id}`);
            console.log(`   Created At: ${existingProject.createdAt}`);
            console.log(`   Last Updated: ${existingProject.updatedAt}\n`);
            
            // Update existing project with new data
            console.log('🔄 Updating existing project...');
            const updatedProject = await dbService.updateProjectData(existingProject.id, parsedData);
            console.log(`✅ Project updated successfully! ID: ${updatedProject.id}\n`);
        } else {
            // Lưu data vào database
            console.log('💾 Saving Plasma data to database...');
            const result = await dbService.saveProjectData(parsedData);
            
            console.log('✅ PLASMA DATA SAVED SUCCESSFULLY!');
            console.log(`   Project ID: ${result.project.id}`);
            console.log(`   Project Name: ${result.project.name}`);
            console.log(`   Symbol: ${result.project.symbol}`);
            console.log(`   Created At: ${result.project.createdAt}`);
        }

        // Save parsed data to JSON for inspection
        const outputFile = 'data/plasma_parsed_data.json';
        await fs.writeFile(outputFile, JSON.stringify(parsedData, null, 2));
        console.log(`💾 Plasma parsed data saved to: ${outputFile}`);

        console.log('\n🎯 SUMMARY:');
        console.log(`   💰 Tokenomic: Total Supply ${parsedData.data.tokenomic.totalSupply.toLocaleString()}, Circulating ${parsedData.data.tokenomic.circulatingSupply.toLocaleString()}`);
        console.log(`   💸 Fundraising: Total Raised $${parsedData.data.fundraising.totalRaised.toLocaleString()}`);
        console.log(`   📈 Price: $${parsedData.data.priceData.price} (${parsedData.data.priceData.change_24h}% 24h)`);
        console.log(`   🏪 Exchanges: ${parsedData.data.exchanges.length} exchanges`);
        console.log(`   🏗️  Investors: ${parsedData.data.investors.length} investors`);
        console.log(`   ❓ FAQs: ${parsedData.data.faqs.length} questions`);
        console.log(`   🎯 Activities: ${parsedData.data.activities.length} activities`);

    } catch (error) {
        console.error('❌ Save Plasma data failed:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        await dbService.disconnect();
    }
}

/**
 * Main function để chọn operation
 */
async function main() {
    const args = process.argv.slice(2);
    const operation = args[0] || 'crawl';

    console.log('🚀 Starting operation: ', operation);
    await testParser();
}

// Run main function
main();
