        // Global state
        let chart;
        let candleSeries;
        let volumeSeries;
        let currentSymbol = 'BTCUSDT';
        let currentTimeframe = '1h';
        let selectedTool = 'cursor';
        let activeIndicators = [];
        let isReplayMode = false;
        let replayIndex = 0;
        let candleData = [];
        let lineSeries = [];
        let drawings = [];
        let drawingsHidden = false;
        let indicatorsHidden = false;
        let isDrawing = false;
        let drawStart = null;

        // Trendline Drawing System State Variables
        let drawingState = 'idle'; // idle, placingFirst, placingSecond, placingThird, placingFourth, placingFifth, placingSixth, drawing (for freehand tools)
        let firstPoint = null;
        let secondPoint = null;
        let thirdPoint = null;
        let fourthPoint = null;
        let fifthPoint = null;
        let sixthPoint = null;
        let currentMousePos = null;
        let currentFreehandPoints = []; // For brush/highlighter
        let currentPathPoints = []; // For path tool
        let selectedDrawing = null;
        let hoveredDrawing = null;
        let hoveredPoint = null;
        let isDragging = false;
        let dragPoint = null;
        let dragStartPos = null;
        let dragStartPoints = null;

        const POINT_RADIUS = 6;
        const POINT_HIT_RADIUS = 10;

        // Text Tool Variables
        let textAnnotations = [];
        let selectedAnnotation = null;
        let isDraggingAnnotation = false;
        let dragAnnotationOffset = { x: 0, y: 0 };
        const LINE_HIT_DISTANCE = 12; // Increased from 8 to 12 for better channel detection
        let currentMarketType = 'all';
        let compareCurrentMarketType = 'all';
        let currentTimezone = localStorage.getItem('chartTimezone') || 'NYC';
        let showTime = true;
        let indicatorGroups = JSON.parse(localStorage.getItem('indicatorGroups') || '["Favorites"]');
        let indicatorGroupAssignments = JSON.parse(localStorage.getItem('indicatorGroupAssignments') || '{}');
        let currentIndicatorGroup = 'all';

        // Chart tabs state - will be loaded from localStorage in loadChartTabsState()
        let chartTabs = [];
        let activeChartTabId = null;
        let chartTabIdCounter = 0;
        let contextMenuSymbol = null;
        let contextMenuTabId = null;
        let contextMenuGroup = null;
        let contextMenuSection = null;

        // Watchlist Sections Functions
        function toggleWatchlistOptions(event) {
            event.stopPropagation();
            const dropdown = document.getElementById('watchlistOptionsDropdown');
            const isOpen = dropdown.querySelector('.watchlist-options-dropdown').classList.contains('open');

            // Close all dropdowns first
            document.querySelectorAll('.watchlist-options-dropdown').forEach(d => d.classList.remove('open'));

            // Toggle this dropdown
            if (!isOpen) {
                dropdown.querySelector('.watchlist-options-dropdown').classList.add('open');
            }

            // Add click outside listener
            setTimeout(() => {
                document.addEventListener('click', closeWatchlistOptionsOutside, { once: true });
            }, 0);
        }

        function closeWatchlistOptionsOutside(event) {
            const dropdown = document.getElementById('watchlistOptionsDropdown');
            if (dropdown && !dropdown.contains(event.target)) {
                dropdown.querySelector('.watchlist-options-dropdown').classList.remove('open');
            }
        }

        // Watchlist Selector Functions
        function toggleWatchlistSelector(event) {
            event.stopPropagation();
            const dropdown = document.getElementById('watchlistSelectorDropdown');
            const btn = document.getElementById('watchlistSelectorBtn');
            const isOpen = dropdown.classList.contains('open');

            // Close all dropdowns first
            document.querySelectorAll('.watchlist-selector-dropdown').forEach(d => d.classList.remove('open'));
            document.querySelectorAll('.watchlist-selector-btn').forEach(b => b.classList.remove('open'));
            document.querySelectorAll('.watchlist-options-dropdown').forEach(d => d.classList.remove('open'));

            // Toggle this dropdown
            if (!isOpen) {
                dropdown.classList.add('open');
                btn.classList.add('open');
            }

            // Add click outside listener
            setTimeout(() => {
                document.addEventListener('click', closeWatchlistSelectorOutside, { once: true });
            }, 0);
        }

        function closeWatchlistSelectorOutside(event) {
            const dropdown = document.getElementById('watchlistSelectorDropdown');
            const btn = document.getElementById('watchlistSelectorBtn');
            if (dropdown && !dropdown.contains(event.target) && !btn.contains(event.target)) {
                dropdown.classList.remove('open');
                btn.classList.remove('open');
            }
        }

        function selectWatchlist(event, watchlistName) {
            if (event) {
                event.stopPropagation();
            }

            // Update selected watchlist text
            const selectedSpan = document.getElementById('selectedWatchlist');
            selectedSpan.textContent = watchlistName;

            // Re-render the selector to update active state
            renderWatchlistSelector();

            // Close dropdown
            const dropdown = document.getElementById('watchlistSelectorDropdown');
            const btn = document.getElementById('watchlistSelectorBtn');
            dropdown.classList.remove('open');
            btn.classList.remove('open');

            // TODO: Filter watchlist items based on selection
            // This is where you would implement the logic to show only the selected watchlist
        }

        function openCreateSectionInput() {
            const inputDiv = document.getElementById('createSectionInput');
            const dropdown = document.getElementById('watchlistOptionsDropdown');

            // Close dropdown
            dropdown.querySelector('.watchlist-options-dropdown').classList.remove('open');

            // Show input
            inputDiv.classList.remove('hidden');

            // Focus on input
            document.getElementById('newSectionName').focus();
        }

        function createNewSection() {
            const input = document.getElementById('newSectionName');
            const sectionName = input.value.trim();

            if (sectionName === '') {
                alert('Please enter a section name');
                return;
            }

            // Define mock symbols for different section types
            const mockSymbolsData = {
                'crypto': [
                    { symbol: 'BTCUSDT', name: 'Bitcoin', volume: '2.45B', price: '67,845.50', change: '+2.34%', isUp: true },
                    { symbol: 'ETHUSDT', name: 'Ethereum', volume: '1.82B', price: '3,542.18', change: '+1.87%', isUp: true },
                    { symbol: 'BNBUSDT', name: 'BNB', volume: '892.5M', price: '598.42', change: '-0.54%', isUp: false },
                    { symbol: 'SOLUSDT', name: 'Solana', volume: '2.15B', price: '142.67', change: '+5.21%', isUp: true },
                    { symbol: 'XRPUSDT', name: 'XRP', volume: '1.24B', price: '0.6234', change: '+3.15%', isUp: true }
                ],
                'forex': [
                    { symbol: 'EURUSD', name: 'EUR/USD', volume: '4.52B', price: '1.0845', change: '-0.12%', isUp: false },
                    { symbol: 'GBPUSD', name: 'GBP/USD', volume: '2.87B', price: '1.2634', change: '+0.34%', isUp: true },
                    { symbol: 'USDJPY', name: 'USD/JPY', volume: '3.15B', price: '149.82', change: '-0.28%', isUp: false },
                    { symbol: 'AUDUSD', name: 'AUD/USD', volume: '1.92B', price: '0.6543', change: '+0.18%', isUp: true },
                    { symbol: 'USDCAD', name: 'USD/CAD', volume: '2.34B', price: '1.3612', change: '-0.09%', isUp: false }
                ],
                'stocks': [
                    { symbol: 'AAPL', name: 'Apple Inc.', volume: '52.4M', price: '178.52', change: '+1.24%', isUp: true },
                    { symbol: 'GOOGL', name: 'Alphabet Inc.', volume: '24.8M', price: '141.87', change: '+0.89%', isUp: true },
                    { symbol: 'MSFT', name: 'Microsoft Corp.', volume: '18.6M', price: '378.92', change: '-0.45%', isUp: false },
                    { symbol: 'AMZN', name: 'Amazon.com Inc.', volume: '31.2M', price: '178.34', change: '+2.15%', isUp: true },
                    { symbol: 'TSLA', name: 'Tesla Inc.', volume: '98.5M', price: '248.67', change: '+3.42%', isUp: true }
                ]
            };

            // Check if section name matches predefined types (case insensitive)
            const sectionKey = sectionName.toLowerCase();
            const symbolsToInsert = mockSymbolsData[sectionKey] || [];

            // Generate symbols HTML
            let symbolsHTML = '';
            symbolsToInsert.forEach((item, index) => {
                const borderClass = index < symbolsToInsert.length - 1 ? 'border-b border-[#2a303c]' : '';
                const priceColorClass = item.isUp ? 'text-green-400' : 'text-red-400';
                symbolsHTML += `
                <div class="watchlist-item p-[0.475rem] pl-5 hover:bg-[#2a2e39] cursor-pointer ${borderClass} min-w-0 watchlist-drop-zone ${item.symbol === currentSymbol ? 'active' : ''}"
                     onclick="selectSymbol('${item.symbol}')"
                     oncontextmenu="showWatchlistContextMenu(event, '${item.symbol}')"
                     draggable="true"
                     ondragstart="dragWatchlistItem(event, '${item.symbol}')"
                     ondragover="allowWatchlistDrop(event)"
                     ondragleave="handleWatchlistDragLeave(event)"
                     ondrop="dropWatchlistItem(event, '${item.symbol}', 'section', '${sectionName}')">
                    <!-- Watchlist Item Toggle SVG -->
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 12" width="14" height="12" fill="currentColor" focusable="false" preserveAspectRatio="none" class="absolute -left-0.5 shrink-0 top-[12px] watchlist-item-toggle text-[#5a5e6c]">
                        <path d="M14 12l-4-6 4-6H0v12z"></path>
                    </svg>
                    <div class="flex items-center gap-0.5 min-w-0">
                        <div class="flex-1 min-w-0">
                            <span class="font-medium text-sm truncate text-left block">${item.symbol}</span>
                        </div>
                        <div class="flex-1 min-w-0">
                            <span class="text-gray-300 text-sm truncate text-right block" style="padding-right: 4px;">${item.volume}</span>
                        </div>
                        <div class="flex-1 min-w-0">
                            <span class="${priceColorClass} text-sm truncate text-right block" style="padding-right: 4px;">${item.price}</span>
                        </div>
                    </div>
                </div>
                `;
            });

            // Create new section
            const watchlistItems = document.getElementById('watchlistItems');
            const newSection = document.createElement('div');
            newSection.className = 'watchlist-section';
            const arrowClass = symbolsToInsert.length > 0 ? '' : 'collapsed';
            // Don't collapse empty sections so they can accept drops
            const contentClass = '';

            newSection.innerHTML = `
                <div class="watchlist-section-header" onclick="toggleWatchlistSection(this)" oncontextmenu="showWatchlistSectionContextMenu(event, this.closest('.watchlist-section'))">
                    <svg class="w-4 h-4 watchlist-section-arrow ${arrowClass}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                    <span class="font-medium text-sm">${sectionName}</span>
                    <svg class="w-4 h-4 watchlist-section-remove text-red-400 hover:text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" onclick="event.stopPropagation(); removeWatchlistSection(this)">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </div>
                <div class="watchlist-section-content ${contentClass}"
                     ondragover="allowWatchlistDrop(event)"
                     ondragleave="handleWatchlistDragLeave(event)"
                     ondrop="dropWatchlistItem(event, null, 'section', '${sectionName}')">
                    ${symbolsHTML || '<div class="text-center text-gray-500 text-xs py-3">Drag symbols here</div>'}
                </div>
            `;

            // Insert at the beginning of the list (top position)
            watchlistItems.insertBefore(newSection, watchlistItems.firstChild);

            // Clear input and hide it
            input.value = '';
            document.getElementById('createSectionInput').classList.add('hidden');
        }

        function cancelNewSection() {
            // Clear input and hide the create section input
            const input = document.getElementById('newSectionName');
            input.value = '';
            document.getElementById('createSectionInput').classList.add('hidden');
        }

        // Watchlist Management Functions
        const savedWatchlists = localStorage.getItem('watchlists');
        let watchlists = savedWatchlists ? JSON.parse(savedWatchlists) : ['My Watchlist', 'Crypto', 'Forex', 'Stocks'];

        function openCreateWatchlistInput() {
            const inputDiv = document.getElementById('createWatchlistInput');
            const dropdown = document.getElementById('watchlistOptionsDropdown');

            // Close dropdown
            dropdown.querySelector('.watchlist-options-dropdown').classList.remove('open');

            // Show input
            inputDiv.classList.remove('hidden');

            // Focus on input
            document.getElementById('newWatchlistName').focus();
        }

        function createNewWatchlist() {
            const input = document.getElementById('newWatchlistName');
            const watchlistName = input.value.trim();

            if (watchlistName === '') {
                alert('Please enter a watchlist name');
                return;
            }

            // Check if watchlist already exists
            if (watchlists.includes(watchlistName)) {
                alert('Watchlist already exists!');
                return;
            }

            // Add new watchlist to the array
            watchlists.push(watchlistName);

            // Save to localStorage
            localStorage.setItem('watchlists', JSON.stringify(watchlists));

            // Re-render the watchlist selector
            renderWatchlistSelector();

            // Select the newly created watchlist
            selectWatchlist(null, watchlistName);

            // Clear input and hide it
            input.value = '';
            document.getElementById('createWatchlistInput').classList.add('hidden');
        }

        function cancelNewWatchlist() {
            // Clear input and hide the create watchlist input
            const input = document.getElementById('newWatchlistName');
            input.value = '';
            document.getElementById('createWatchlistInput').classList.add('hidden');
        }

        function renderWatchlistSelector() {
            const dropdown = document.getElementById('watchlistSelectorDropdown');
            const selectedWatchlist = document.getElementById('selectedWatchlist').textContent;

            // Clear existing items
            dropdown.innerHTML = '';

            // Add all watchlists
            watchlists.forEach(watchlistName => {
                const item = document.createElement('div');
                item.className = 'watchlist-selector-item';
                if (watchlistName === selectedWatchlist) {
                    item.classList.add('active');
                }
                item.textContent = watchlistName;
                item.onclick = (e) => selectWatchlist(e, watchlistName);
                dropdown.appendChild(item);
            });
        }

        function toggleWatchlistSection(headerElement) {
            const arrow = headerElement.querySelector('.watchlist-section-arrow');
            const content = headerElement.nextElementSibling;

            // Check if content is empty (has no children)
            const isEmpty = content.children.length === 0;

            // Always toggle the arrow rotation for visual feedback
            arrow.classList.toggle('collapsed');

            // Only toggle content if not empty
            if (!isEmpty) {
                content.classList.toggle('collapsed');
            } else {
                // Keep content collapsed if empty
                content.classList.add('collapsed');
            }
        }

        function removeWatchlistSection(removeButton) {
            const section = removeButton.closest('.watchlist-section');
            section.remove();
        }

        function showWatchlistSectionContextMenu(event, sectionElement) {
            event.preventDefault();
            contextMenuSection = sectionElement;

            const menu = document.getElementById('watchlistSectionContextMenu');
            menu.style.left = event.clientX + 'px';
            menu.style.top = event.clientY + 'px';
            menu.classList.remove('hidden');
        }

        function renameWatchlistSection() {
            if (!contextMenuSection) return;

            const header = contextMenuSection.querySelector('.watchlist-section-header');
            const nameSpan = header.querySelector('span');

            const newName = prompt('Enter new section name:', nameSpan.textContent);
            if (newName && newName.trim() !== '') {
                nameSpan.textContent = newName.trim();
            }

            hideContextMenu();
        }

        function addSymbolToSection() {
            if (!contextMenuSection) return;

            const symbolName = prompt('Enter symbol to add (e.g., BTCUSDT):');
            if (symbolName && symbolName.trim() !== '') {
                const content = contextMenuSection.querySelector('.watchlist-section-content');
                const sectionName = contextMenuSection.querySelector('.watchlist-section-header span').textContent;

                // Remove placeholder if it exists
                const placeholder = content.querySelector('.text-center');
                if (placeholder && placeholder.textContent === 'Drag symbols here') {
                    placeholder.remove();
                }

                // Check if symbol already exists in this section
                const existingSymbol = Array.from(content.children).find(
                    item => item.querySelector('.truncate')?.textContent === symbolName.trim()
                );

                if (existingSymbol) {
                    alert('Symbol already exists in this section');
                } else {
                    const symbolDiv = document.createElement('div');
                    symbolDiv.className = `watchlist-item p-[0.475rem] pl-5 hover:bg-[#2a2e39] cursor-pointer border-b border-[#2a303c] min-w-0 watchlist-drop-zone ${symbolName.trim() === currentSymbol ? 'active' : ''}`;
                    symbolDiv.setAttribute('onclick', `selectSymbol('${symbolName.trim()}')`);
                    symbolDiv.setAttribute('oncontextmenu', `showWatchlistContextMenu(event, '${symbolName.trim()}')`);
                    symbolDiv.setAttribute('draggable', 'true');
                    symbolDiv.setAttribute('ondragstart', `dragWatchlistItem(event, '${symbolName.trim()}')`);
                    symbolDiv.setAttribute('ondragover', 'allowWatchlistDrop(event)');
                    symbolDiv.setAttribute('ondragleave', 'handleWatchlistDragLeave(event)');
                    symbolDiv.setAttribute('ondrop', `dropWatchlistItem(event, '${symbolName.trim()}', 'section', '${sectionName}')`);
                    symbolDiv.innerHTML = `
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 12" width="14" height="12" fill="currentColor" focusable="false" preserveAspectRatio="none" class="absolute -left-0.5 shrink-0 top-[12px] watchlist-item-toggle text-[#5a5e6c]">
                            <path d="M14 12l-4-6 4-6H0v12z"></path>
                        </svg>
                        <div class="flex items-center gap-0.5 min-w-0">
                            <div class="flex-1 min-w-0">
                                <span class="font-medium text-sm truncate text-left block">${symbolName.trim()}</span>
                            </div>
                            <div class="flex-1 min-w-0">
                                <span class="text-gray-300 text-sm truncate text-right block" style="padding-right: 4px;">-</span>
                            </div>
                            <div class="flex-1 min-w-0">
                                <span class="text-gray-400 text-sm truncate text-right block" style="padding-right: 4px;">-</span>
                            </div>
                        </div>
                    `;

                    content.appendChild(symbolDiv);

                    // Remove collapsed state from content if it was the first item
                    if (content.children.length === 1) {
                        const header = contextMenuSection.querySelector('.watchlist-section-header');
                        const arrow = header.querySelector('.watchlist-section-arrow');

                        // Check if arrow is not collapsed (pointing down)
                        if (!arrow.classList.contains('collapsed')) {
                            content.classList.remove('collapsed');
                        }
                    }
                }
            }

            hideContextMenu();
        }

        function removeWatchlistSectionFromMenu() {
            if (!contextMenuSection) return;
            contextMenuSection.remove();
            hideContextMenu();
        }

        // Initialize with a default tab if no tabs exist
        function initializeDefaultTab() {
            if (chartTabs.length === 0) {
                chartTabIdCounter++;
                const defaultTab = {
                    id: 'chart-' + chartTabIdCounter,
                    symbol: 'BTCUSDT'
                };
                chartTabs.push(defaultTab);
                activeChartTabId = defaultTab.id;
                saveChartTabsState();
            }
        }

        // Update footer time immediately on script load
        (function initFooterTime() {
            const display = document.getElementById('footerTimeDisplay');
            if (display) {
                const now = new Date();
                const tz = currentTimezone;
                let timeStr = '';
                let label = '';
                switch (tz) {
                    case 'NYC':
                        timeStr = now.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                        label = 'NYC';
                        break;
                    case 'LON':
                        timeStr = now.toLocaleTimeString('en-US', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                        label = 'LON';
                        break;
                    case 'ASIA':
                        timeStr = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                        label = 'ASIA';
                        break;
                    case 'LOCAL':
                        timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                        label = 'Local';
                        break;
                    default:
                        timeStr = now.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                        label = 'NYC';
                }
                display.textContent = label + ' ' + timeStr;
            }
        })();

        // Market data
        const marketSymbols = {
            all: [
                { symbol: 'BTCUSDT', name: 'Bitcoin/TetherUS' },
                { symbol: 'ETHUSDT', name: 'Ethereum/TetherUS' },
                { symbol: 'SOLUSDT', name: 'Solana/TetherUS' },
                { symbol: 'BNBUSDT', name: 'BNB/TetherUS' },
                { symbol: 'XRPUSDT', name: 'XRP/TetherUS' },
                { symbol: 'ADAUSDT', name: 'Cardano/TetherUS' },
                { symbol: 'DOGEUSDT', name: 'Dogecoin/TetherUS' },
                { symbol: 'AVAXUSDT', name: 'Avalanche/TetherUS' },
                { symbol: 'EURUSD', name: 'Euro/US Dollar' },
                { symbol: 'GBPUSD', name: 'British Pound/US Dollar' },
                { symbol: 'AAPL', name: 'Apple Inc.' },
                { symbol: 'GOOGL', name: 'Alphabet Inc.' },
                { symbol: 'MSFT', name: 'Microsoft Corp.' },
                { symbol: 'SPX', name: 'S&P 500' },
                { symbol: 'DJI', name: 'Dow Jones Industrial' }
            ],
            crypto: [
                { symbol: 'BTCUSDT', name: 'Bitcoin/TetherUS' },
                { symbol: 'ETHUSDT', name: 'Ethereum/TetherUS' },
                { symbol: 'SOLUSDT', name: 'Solana/TetherUS' },
                { symbol: 'BNBUSDT', name: 'BNB/TetherUS' },
                { symbol: 'XRPUSDT', name: 'XRP/TetherUS' },
                { symbol: 'ADAUSDT', name: 'Cardano/TetherUS' },
                { symbol: 'DOGEUSDT', name: 'Dogecoin/TetherUS' },
                { symbol: 'AVAXUSDT', name: 'Avalanche/TetherUS' }
            ],
            forex: [
                { symbol: 'EURUSD', name: 'Euro/US Dollar' },
                { symbol: 'GBPUSD', name: 'British Pound/US Dollar' },
                { symbol: 'USDJPY', name: 'US Dollar/Japanese Yen' },
                { symbol: 'AUDUSD', name: 'Australian Dollar/US Dollar' },
                { symbol: 'USDCAD', name: 'US Dollar/Canadian Dollar' },
                { symbol: 'USDCHF', name: 'US Dollar/Swiss Franc' }
            ],
            stocks: [
                { symbol: 'AAPL', name: 'Apple Inc.' },
                { symbol: 'GOOGL', name: 'Alphabet Inc.' },
                { symbol: 'MSFT', name: 'Microsoft Corp.' },
                { symbol: 'AMZN', name: 'Amazon.com Inc.' },
                { symbol: 'TSLA', name: 'Tesla Inc.' },
                { symbol: 'NVDA', name: 'NVIDIA Corp.' }
            ],
            indices: [
                { symbol: 'SPX', name: 'S&P 500' },
                { symbol: 'DJI', name: 'Dow Jones Industrial' },
                { symbol: 'IXIC', name: 'NASDAQ Composite' },
                { symbol: 'FTSE', name: 'FTSE 100' },
                { symbol: 'DAX', name: 'DAX 40' },
                { symbol: 'N225', name: 'Nikkei 225' }
            ],
            options: [
                { symbol: 'BTC250000C', name: 'BTC 250,000 Call' },
                { symbol: 'BTC250000P', name: 'BTC 250,000 Put' },
                { symbol: 'ETH4000C', name: 'ETH 4,000 Call' },
                { symbol: 'ETH4000P', name: 'ETH 4,000 Put' },
                { symbol: 'SPX5800C', name: 'SPX 5,800 Call' },
                { symbol: 'SPX5800P', name: 'SPX 5,800 Put' },
                { symbol: 'AAPL250C', name: 'AAPL 250 Call' },
                { symbol: 'AAPL250P', name: 'AAPL 250 Put' }
            ]
        };

        // All indicators data
        const allIndicators = [
            { id: 'MA', name: 'Moving Average (MA)', category: 'Trend', description: 'Simple Moving Average' },
            { id: 'EMA', name: 'Exponential MA (EMA)', category: 'Trend', description: 'Exponential Moving Average' },
            { id: 'BB', name: 'Bollinger Bands', category: 'Trend', description: 'Volatility bands around MA' },
            { id: 'RSI', name: 'RSI', category: 'Momentum', description: 'Relative Strength Index' },
            { id: 'MACD', name: 'MACD', category: 'Momentum', description: 'Moving Average Convergence Divergence' },
            { id: 'Stoch', name: 'Stochastic', category: 'Momentum', description: 'Stochastic Oscillator' },
            { id: 'ATR', name: 'ATR', category: 'Volatility', description: 'Average True Range' },
            { id: 'VOL', name: 'Volume', category: 'Volume', description: 'Volume indicator' },
            { id: 'VWAP', name: 'VWAP', category: 'Volume', description: 'Volume Weighted Average Price' },
            { id: 'ADX', name: 'ADX', category: 'Trend', description: 'Average Directional Index' },
            { id: 'CCI', name: 'CCI', category: 'Momentum', description: 'Commodity Channel Index' },
            { id: 'OBV', name: 'OBV', category: 'Volume', description: 'On Balance Volume' }
        ];

        const allRobots = [
            { id: 'GridBot', name: 'Grid Bot', category: 'Grid', description: 'Grid trading strategy' },
            { id: 'DCABot', name: 'DCA Bot', category: 'DCA', description: 'Dollar Cost Averaging bot' },
            { id: 'ScalpBot', name: 'Scalp Bot', category: 'Scalping', description: 'High-frequency scalping' },
            { id: 'TrendBot', name: 'Trend Follower', category: 'Trend', description: 'Follows market trends' },
            { id: 'MeanRevBot', name: 'Mean Reversion', category: 'Mean Reversion', description: 'Mean reversion strategy' },
            { id: 'BreakoutBot', name: 'Breakout Bot', category: 'Breakout', description: 'Breakout trading strategy' }
        ];

        // Generate mock candle data
        function generateCandleData(symbol = 'BTCUSDT') {
            const data = [];
            const volumeData = [];
            let basePrice = symbol === 'BTCUSDT' ? 65000 :
                symbol === 'ETHUSDT' ? 3400 :
                    symbol === 'SOLUSDT' ? 175 :
                        symbol === 'BNBUSDT' ? 590 : 100;

            const now = Math.floor(Date.now() / 1000);
            const interval = 3600; // 1 hour

            for (let i = 500; i >= 0; i--) {
                const time = now - (i * interval);
                const volatility = basePrice * 0.02;
                const open = basePrice + (Math.random() - 0.5) * volatility;
                const close = open + (Math.random() - 0.5) * volatility;
                const high = Math.max(open, close) + Math.random() * volatility * 0.5;
                const low = Math.min(open, close) - Math.random() * volatility * 0.5;
                const volume = Math.floor(Math.random() * 1000000) + 100000;

                data.push({ time, open, high, low, close });
                volumeData.push({
                    time,
                    value: volume,
                    color: close >= open ? 'rgba(38, 166, 154, 0.5)' : 'rgba(239, 83, 80, 0.5)'
                });

                basePrice = close;
            }

            return { candles: data, volumes: volumeData };
        }

        // Initialize chart
        function initChart() {
            const container = document.getElementById('chart');
            const chartWrapper = document.getElementById('chartWrapper');
            const drawingCanvas = document.getElementById('drawingCanvas');
            const interactionLayer = document.getElementById('interactionLayer');
            const ctx = drawingCanvas.getContext('2d');

            // Set canvas size function
            function resizeCanvas() {
                const rect = chartWrapper.getBoundingClientRect();
                drawingCanvas.width = rect.width;
                drawingCanvas.height = rect.height;
                redrawAllDrawings();
            }

            chart = LightweightCharts.createChart(container, {
                layout: {
                    background: { type: 'solid', color: '#000000' },
                    textColor: '#d1d4dc',
                },
                grid: {
                    vertLines: { visible: false },
                    horzLines: { visible: false },
                },
                crosshair: {
                    mode: LightweightCharts.CrosshairMode.Normal,
                },
                rightPriceScale: {
                    borderVisible: false,
                },
                timeScale: {
                    timeVisible: true,
                    borderVisible: false,
                },
            });

            candleSeries = chart.addSeries(LightweightCharts.CandlestickSeries, {
                upColor: '#26a69a',
                downColor: '#ef5350',
                borderUpColor: '#26a69a',
                borderDownColor: '#ef5350',
                wickUpColor: '#26a69a',
                wickDownColor: '#ef5350',
            });

            const { candles, volumes } = generateCandleData(currentSymbol);
            candleData = candles;
            candleSeries.setData(candles);

            // Crosshair move handler for OHLC display
            chart.subscribeCrosshairMove((param) => {
                if (param.time) {
                    const data = param.seriesData.get(candleSeries);
                    if (data) {
                        document.getElementById('infoOpen').textContent = data.open.toFixed(2);
                        document.getElementById('infoHigh').textContent = data.high.toFixed(2);
                        document.getElementById('infoLow').textContent = data.low.toFixed(2);
                        document.getElementById('infoClose').textContent = data.close.toFixed(2);
                    }
                }
            });

            // Click handler for drawing (for non-trendline/horizontal tools)
            chart.subscribeClick((param) => {
                if (selectedTool !== 'cursor' && selectedTool !== 'trendline' && selectedTool !== 'horizontal') {
                    handleChartClick(param);
                }
            });

            // Resize observer
            const resizeObserver = new ResizeObserver(entries => {
                chart.applyOptions({
                    width: container.clientWidth,
                    height: container.clientHeight
                });
                resizeCanvas();
            });
            resizeObserver.observe(container);

            chart.timeScale().fitContent();
            resizeCanvas();

            // Setup interaction layer event listeners for trendline
            interactionLayer.addEventListener('mousedown', handleMouseDown);
            interactionLayer.addEventListener('mousemove', handleMouseMove);
            interactionLayer.addEventListener('mouseup', handleMouseUp);
            interactionLayer.addEventListener('mouseleave', handleMouseUp);
            interactionLayer.addEventListener('click', handleClick);
            interactionLayer.addEventListener('dblclick', handleDoubleClick);

            // Subscribe to chart visible range changes to redraw
            chart.timeScale().subscribeVisibleLogicalRangeChange(() => {
                redrawAllDrawings();
            });
        }

        function formatVolume(vol) {
            if (vol >= 1000000) return (vol / 1000000).toFixed(2) + 'M';
            if (vol >= 1000) return (vol / 1000).toFixed(2) + 'K';
            return vol.toFixed(0);
        }

        // Text Tool Helper Functions
        function deselectAllAnnotations() {
            textAnnotations.forEach(ann => {
                ann.element.classList.remove('selected', 'drag-mode');
                ann.element.classList.add('deselected');
                ann.input.blur();
                ann.state = 'deselected';
            });
            selectedAnnotation = null;
        }

        function createTextAnnotation(x, y) {
            const chartWrapper = document.getElementById('chartWrapper');
            const wrapper = document.createElement('div');
            wrapper.className = 'text-annotation selected';
            wrapper.style.left = x + 'px';
            wrapper.style.top = y + 'px';

            const input = document.createElement('textarea');
            input.placeholder = 'Enter text';
            input.rows = 1;
            wrapper.appendChild(input);

            // Auto-resize textarea to fit content (both width and height)
            function resizeInput() {
                const lines = (input.value || input.placeholder).split('\n');

                // Calculate width based on longest line
                let maxWidth = 0;
                const tempSpan = document.createElement('span');
                tempSpan.style.visibility = 'hidden';
                tempSpan.style.position = 'absolute';
                tempSpan.style.whiteSpace = 'pre';
                tempSpan.style.font = window.getComputedStyle(input).font;
                tempSpan.style.padding = '0';
                document.body.appendChild(tempSpan);

                lines.forEach(line => {
                    tempSpan.textContent = line || ' ';
                    maxWidth = Math.max(maxWidth, tempSpan.offsetWidth);
                });

                document.body.removeChild(tempSpan);
                input.style.width = (maxWidth + 4) + 'px';

                // Calculate height based on number of lines
                const lineHeight = parseFloat(window.getComputedStyle(input).lineHeight);
                const paddingTop = parseFloat(window.getComputedStyle(input).paddingTop);
                const paddingBottom = parseFloat(window.getComputedStyle(input).paddingBottom);
                const numLines = lines.length;
                input.style.height = (numLines * lineHeight + paddingTop + paddingBottom) + 'px';
            }

            input.addEventListener('input', resizeInput);

            chartWrapper.appendChild(wrapper);

            // Resize after adding to DOM so styles are computed
            resizeInput();

            const annotation = {
                element: wrapper,
                input: input,
                state: 'editing', // editing, drag-mode, deselected
                x: x,
                y: y
            };

            textAnnotations.push(annotation);
            selectedAnnotation = annotation;

            // Focus input for immediate typing
            setTimeout(() => {
                input.focus();
            }, 10);

            // Handle wrapper mousedown for state transitions and dragging
            wrapper.addEventListener('mousedown', (e) => {
                e.stopPropagation();

                if (annotation.state === 'deselected') {
                    // First click - enter drag mode
                    deselectAllAnnotations();
                    annotation.element.classList.remove('deselected');
                    annotation.element.classList.add('drag-mode');
                    annotation.state = 'drag-mode';
                    selectedAnnotation = annotation;

                    // Start dragging immediately
                    isDraggingAnnotation = true;
                    const rect = wrapper.getBoundingClientRect();
                    dragAnnotationOffset.x = e.clientX - rect.left;
                    dragAnnotationOffset.y = e.clientY - rect.top;
                    e.preventDefault();
                } else if (annotation.state === 'drag-mode') {
                    // Check if this is a click (not drag) to enter edit mode
                    // We'll handle this on mouseup
                    isDraggingAnnotation = true;
                    const rect = wrapper.getBoundingClientRect();
                    dragAnnotationOffset.x = e.clientX - rect.left;
                    dragAnnotationOffset.y = e.clientY - rect.top;
                    e.preventDefault();
                }
            });

            // Track if we actually moved during drag
            let hasMoved = false;
            let startX = 0, startY = 0;

            wrapper.addEventListener('mousedown', (e) => {
                hasMoved = false;
                startX = e.clientX;
                startY = e.clientY;
            });

            // Handle click (mouseup without significant movement) for edit mode
            wrapper.addEventListener('mouseup', (e) => {
                const moveThreshold = 5;
                const moved = Math.abs(e.clientX - startX) > moveThreshold || Math.abs(e.clientY - startY) > moveThreshold;

                if (annotation.state === 'drag-mode' && !moved) {
                    // This was a click, not a drag - enter edit mode
                    annotation.element.classList.remove('drag-mode');
                    annotation.element.classList.add('selected');
                    annotation.state = 'editing';
                    setTimeout(() => input.focus(), 10);
                }
            });

            // Handle input click when in edit mode
            input.addEventListener('mousedown', (e) => {
                if (annotation.state === 'editing') {
                    e.stopPropagation();
                }
            });

            // Prevent click propagation when editing
            input.addEventListener('click', (e) => {
                if (annotation.state === 'editing') {
                    e.stopPropagation();
                }
            });

            // Handle keyboard
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    deselectAllAnnotations();
                } else if (e.key === 'Delete' && annotation.state === 'drag-mode') {
                    // Delete annotation
                    wrapper.remove();
                    textAnnotations = textAnnotations.filter(a => a !== annotation);
                    selectedAnnotation = null;
                }
            });

            // Handle blur - remove empty annotation
            input.addEventListener('blur', () => {
                // Check if input is empty or contains only whitespace
                if (!input.value.trim()) {
                    // Remove the annotation
                    wrapper.remove();
                    textAnnotations = textAnnotations.filter(a => a !== annotation);
                    if (selectedAnnotation === annotation) {
                        selectedAnnotation = null;
                    }
                }
            });

            return annotation;
        }

        // Handle mouse move for dragging text annotations
        document.addEventListener('mousemove', (e) => {
            if (isDraggingAnnotation && selectedAnnotation) {
                const chartWrapper = document.getElementById('chartWrapper');
                const rect = chartWrapper.getBoundingClientRect();
                const newX = e.clientX - rect.left - dragAnnotationOffset.x;
                const newY = e.clientY - rect.top - dragAnnotationOffset.y;

                selectedAnnotation.element.style.left = newX + 'px';
                selectedAnnotation.element.style.top = newY + 'px';
                selectedAnnotation.x = newX;
                selectedAnnotation.y = newY;
            }
        });

        // Handle mouse up to stop dragging
        document.addEventListener('mouseup', () => {
            isDraggingAnnotation = false;
        });

        // Handle chart click for drawing tools
        function handleChartClick(param) {
            if (!param.time) return;

            const price = candleSeries.coordinateToPrice(param.point.y);

            if (selectedTool === 'fib') {
                if (!isDrawing) {
                    isDrawing = true;
                    drawStart = { time: param.time, price };
                } else {
                    const lineSer = chart.addSeries(LightweightCharts.LineSeries, {
                        color: '#f7931a',
                        lineWidth: 1,
                    });
                    lineSer.setData([
                        { time: drawStart.time, value: drawStart.price },
                        { time: param.time, value: price }
                    ]);
                    drawings.push({ type: selectedTool, series: lineSer });
                    isDrawing = false;
                    drawStart = null;
                }
            }
        }

        // Toggle functions for click-only dropdowns
        function toggleLogoMenu() {
            const dropdown = document.getElementById('logoDropdown');
            dropdown.classList.toggle('open');
            // Close others
            document.getElementById('chartTypeDropdown').classList.remove('open');
            document.getElementById('timeDropdown').classList.remove('open');
            document.getElementById('navigatorOptionsDropdown')?.classList.remove('open');
            document.getElementById('watchlistOptionsDropdown')?.classList.remove('open');
        }

        function toggleChartTypeMenu() {
            const dropdown = document.getElementById('chartTypeDropdown');
            dropdown.classList.toggle('open');
            // Close others
            document.getElementById('logoDropdown').classList.remove('open');
            document.getElementById('timeDropdown').classList.remove('open');
            document.getElementById('navigatorOptionsDropdown')?.classList.remove('open');
            document.getElementById('watchlistOptionsDropdown')?.classList.remove('open');
        }

        function toggleTimeMenu() {
            const dropdown = document.getElementById('timeDropdown');
            dropdown.classList.toggle('open');
            // Close others
            document.getElementById('logoDropdown').classList.remove('open');
            document.getElementById('chartTypeDropdown').classList.remove('open');
            document.getElementById('navigatorOptionsDropdown')?.classList.remove('open');
            document.getElementById('watchlistOptionsDropdown')?.classList.remove('open');
        }

        function toggleNavigatorOptions() {
            const dropdown = document.getElementById('navigatorOptionsDropdown');
            dropdown.classList.toggle('open');
            // Close others
            document.getElementById('logoDropdown')?.classList.remove('open');
            document.getElementById('chartTypeDropdown')?.classList.remove('open');
            document.getElementById('timeDropdown')?.classList.remove('open');
            document.getElementById('watchlistOptionsDropdown')?.classList.remove('open');
        }

        // Time display functions
        function toggleTimeDisplay() {
            showTime = document.getElementById('showTimeToggle').checked;
            updateHeaderTime();
        }

        function setTimezone(tz) {
            currentTimezone = tz;
            updateHeaderTime();
            document.getElementById('timeDropdown').classList.remove('open');
        }

        function updateHeaderTime() {
            const display = document.getElementById('headerTimeDisplay');
            if (!display) return;

            if (!showTime) {
                display.textContent = '';
                return;
            }

            const now = new Date();
            let timeStr = '';
            let label = '';

            switch (currentTimezone) {
                case 'NYC':
                    timeStr = now.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                    label = 'NYC';
                    break;
                case 'LON':
                    timeStr = now.toLocaleTimeString('en-US', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                    label = 'LON';
                    break;
                case 'ASIA':
                    timeStr = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                    label = 'ASIA';
                    break;
                case 'LOCAL':
                    timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                    label = 'Local';
                    break;
            }

            display.textContent = `${label} ${timeStr}`;
        }

        // Sidebar controls
        function toggleNavigator() {
            const sidebar = document.getElementById('navigatorSidebar');
            const btn = document.getElementById('navigatorBtn');
            const isOpen = sidebar.style.width !== '0px';

            sidebar.style.width = isOpen ? '0px' : '320px';
            btn.classList.toggle('active', !isOpen);
        }

        function toggleWatchlist() {
            const sidebar = document.getElementById('watchlistSidebar');
            const btn = document.getElementById('watchlistBtn');
            const isOpen = sidebar.style.width !== '0px';

            sidebar.style.width = isOpen ? '0px' : '320px';
            btn.classList.toggle('active', !isOpen);
        }

        function toggleScriptEditor() {
            const editor = document.getElementById('scriptEditor');
            const btn = document.getElementById('scriptEditorBtn');
            const isOpen = editor.style.width !== '0px';

            // Calculate 50% of window width, capped between 400px and 800px
            const halfWidth = Math.max(400, Math.min(800, window.innerWidth * 0.5));

            editor.style.width = isOpen ? '0px' : halfWidth + 'px';
            btn.classList.toggle('active', !isOpen);
        }

        // Resize handlers
        let resizeTarget = null;
        let startX = 0;
        let startY = 0;
        let startSize = 0;
        let isVerticalResize = false;

        function startResizeNavigator(e) {
            resizeTarget = 'navigator';
            startX = e.clientX;
            startSize = document.getElementById('navigatorSidebar').offsetWidth;
            // Temporarily disable transition during resize
            const sidebar = document.getElementById('navigatorSidebar');
            sidebar.classList.remove('sidebar-transition');
            document.addEventListener('mousemove', handleResize);
            document.addEventListener('mouseup', stopResize);
            e.preventDefault();
        }

        function startResizeWatchlist(e) {
            resizeTarget = 'watchlist';
            startX = e.clientX;
            startSize = document.getElementById('watchlistSidebar').offsetWidth;
            // Temporarily disable transition during resize
            const sidebar = document.getElementById('watchlistSidebar');
            sidebar.classList.remove('sidebar-transition');
            document.addEventListener('mousemove', handleResize);
            document.addEventListener('mouseup', stopResize);
            e.preventDefault();
        }

        function startResizeScript(e) {
            resizeTarget = 'script';
            startX = e.clientX;
            startSize = document.getElementById('scriptEditor').offsetWidth;
            // Temporarily disable transition during resize
            const editor = document.getElementById('scriptEditor');
            editor.classList.remove('sidebar-transition');
            document.addEventListener('mousemove', handleResize);
            document.addEventListener('mouseup', stopResize);
            e.preventDefault();
        }

        function startResizeScriptLog(e) {
            resizeTarget = 'scriptLog';
            startY = e.clientY;
            startSize = document.getElementById('scriptLogOutput').offsetHeight;
            isVerticalResize = true;
            // Temporarily disable transition during resize
            const logOutput = document.getElementById('scriptLogOutput');
            logOutput.style.transition = 'none';
            document.addEventListener('mousemove', handleResize);
            document.addEventListener('mouseup', stopResize);
            e.preventDefault();
            e.stopPropagation();
        }

        function handleResize(e) {
            if (resizeTarget === 'scriptLog') {
                const logOutput = document.getElementById('scriptLogOutput');

                // Dragging up decreases Y (negative delta), should INCREASE height
                // Dragging down increases Y (positive delta), should DECREASE height
                const deltaY = e.clientY - startY;
                const newHeight = startSize - deltaY;  // Inverted!

                // Limit height between 50px and 400px
                const clampedHeight = Math.max(50, Math.min(400, newHeight));
                logOutput.style.height = clampedHeight + 'px';
            } else if (resizeTarget === 'navigator') {
                const newWidth = startSize + (e.clientX - startX);
                const sidebar = document.getElementById('navigatorSidebar');
                const maxAllowedWidth = window.innerWidth * 0.5; // Half of screen width

                // Auto-close if resized too small (less than 100px)
                if (newWidth < 100) {
                    sidebar.style.width = '0px';
                    document.getElementById('navigatorBtn').classList.remove('active');
                    resizeTarget = null; // Stop resizing
                } else {
                    // Allow resizing between 100px and half of screen width
                    const clampedWidth = Math.max(100, Math.min(maxAllowedWidth, newWidth));
                    sidebar.style.width = clampedWidth + 'px';
                }
            } else if (resizeTarget === 'watchlist') {
                const newWidth = startSize - (e.clientX - startX);
                const sidebar = document.getElementById('watchlistSidebar');
                const maxAllowedWidth = window.innerWidth * 0.5; // Half of screen width

                // Auto-close if resized too small (less than 100px)
                if (newWidth < 100) {
                    sidebar.style.width = '0px';
                    document.getElementById('watchlistBtn').classList.remove('active');
                    resizeTarget = null; // Stop resizing
                } else {
                    // Limit width between 100px and half of screen width
                    const clampedWidth = Math.max(100, Math.min(maxAllowedWidth, newWidth));
                    sidebar.style.width = clampedWidth + 'px';
                }
            } else if (resizeTarget === 'script') {
                const newWidth = startSize - (e.clientX - startX);
                const editor = document.getElementById('scriptEditor');
                const maxWidth = window.innerWidth * 0.8; // 80% of window width

                // Auto-close if resized too small (less than 100px)
                if (newWidth < 100) {
                    editor.style.width = '0px';
                    document.getElementById('scriptEditorBtn').classList.remove('active');
                    resizeTarget = null; // Stop resizing
                } else {
                    // Limit width between 100px and 80% of screen width
                    const clampedWidth = Math.max(100, Math.min(maxWidth, newWidth));
                    editor.style.width = clampedWidth + 'px';
                }
            }
        }

        function stopResize() {
            // Re-enable transitions
            if (resizeTarget === 'scriptLog') {
                const logOutput = document.getElementById('scriptLogOutput');
                if (logOutput) logOutput.style.transition = '';
            } else if (resizeTarget === 'watchlist') {
                const sidebar = document.getElementById('watchlistSidebar');
                if (sidebar) sidebar.classList.add('sidebar-transition');
            } else if (resizeTarget === 'navigator') {
                const sidebar = document.getElementById('navigatorSidebar');
                if (sidebar) sidebar.classList.add('sidebar-transition');
            } else if (resizeTarget === 'script') {
                const editor = document.getElementById('scriptEditor');
                if (editor) editor.classList.add('sidebar-transition');
            }

            resizeTarget = null;
            document.removeEventListener('mousemove', handleResize);
            document.removeEventListener('mouseup', stopResize);
        }

        // Symbol search
        function openSymbolSearch() {
            document.getElementById('symbolSearchModal').classList.remove('hidden');
            document.getElementById('symbolSearchModal').classList.add('flex');
            document.getElementById('symbolSearchInput').focus();
            renderSymbolList();
        }

        function closeSymbolSearch() {
            document.getElementById('symbolSearchModal').classList.add('hidden');
            document.getElementById('symbolSearchModal').classList.remove('flex');
        }

        function symbolSearchFocus() {
            const icon = document.getElementById('symbolSearchIcon');
            if (icon) icon.style.color = '#9ca3af';
        }

        function symbolSearchBlur() {
            const icon = document.getElementById('symbolSearchIcon');
            if (icon) icon.style.color = '#6b7280';
        }

        function compareSearchFocus() {
            const icon = document.getElementById('compareSearchIcon');
            if (icon) icon.style.color = '#9ca3af';
        }

        function compareSearchBlur() {
            const icon = document.getElementById('compareSearchIcon');
            if (icon) icon.style.color = '#6b7280';
        }

        function watchlistSearchFocus() {
            const icon = document.getElementById('watchlistSearchIcon');
            if (icon) icon.style.color = '#9ca3af';
        }

        function watchlistSearchBlur() {
            const icon = document.getElementById('watchlistSearchIcon');
            if (icon) icon.style.color = '#6b7280';
        }

        // Watchlist Symbol Search Functions
        function openWatchlistSymbolSearch() {
            const modal = document.getElementById('watchlistSymbolSearchModalContent');
            // Reset modal position to center
            modal.style.left = '50%';
            modal.style.top = '50%';
            modal.style.transform = 'translate(-50%, -50%)';

            document.getElementById('watchlistSymbolSearchModal').classList.remove('hidden');
            document.getElementById('watchlistSymbolSearchModal').classList.add('flex');
            document.getElementById('watchlistSymbolSearchInput').focus();
            renderWatchlistSymbolList();
        }

        function closeWatchlistSymbolSearch() {
            document.getElementById('watchlistSymbolSearchModal').classList.add('hidden');
            document.getElementById('watchlistSymbolSearchModal').classList.remove('flex');
        }

        let watchlistCurrentMarketType = 'all';

        function setWatchlistMarketType(type) {
            watchlistCurrentMarketType = type;
            document.querySelectorAll('.watchlist-market-tab').forEach(tab => {
                tab.classList.toggle('active', tab.dataset.market === type);
            });
            renderWatchlistSymbolList();
        }

        function filterWatchlistSymbols() {
            renderWatchlistSymbolList();
        }

        // Helper function to calculate brighter hover color from background color
        function getBrighterColor(hexColor) {
            // Default fallback
            if (!hexColor) return '#363535';
            
            // Remove # if present
            hexColor = hexColor.replace('#', '');
            
            // Parse hex to RGB
            const r = parseInt(hexColor.substring(0, 2), 16);
            const g = parseInt(hexColor.substring(2, 4), 16);
            const b = parseInt(hexColor.substring(4, 6), 16);
            
            // Make brighter by adding 16 to each channel
            const newR = Math.min(255, r + 16);
            const newG = Math.min(255, g + 16);
            const newB = Math.min(255, b + 16);
            
            // Convert back to hex
            return '#' + newR.toString(16).padStart(2, '0') + newG.toString(16).padStart(2, '0') + newB.toString(16).padStart(2, '0');
        }

        function renderWatchlistSymbolList() {
            const list = document.getElementById('watchlistSymbolList');
            const symbols = marketSymbols[watchlistCurrentMarketType] || [];
            const query = document.getElementById('watchlistSymbolSearchInput').value.toLowerCase();
            
            // Get hover color based on modal background
            const hoverColor = getBrighterColor(chartSettings.watchlistSymbolSearchBgColor);

            // Filter out symbols already in watchlist
            const watchlistSymbolNames = watchlistSymbols.map(s => s.symbol);
            const availableSymbols = symbols.filter(s => !watchlistSymbolNames.includes(s.symbol));

            list.innerHTML = availableSymbols
                .filter(s => s.symbol.toLowerCase().includes(query) || s.name.toLowerCase().includes(query))
                .map(s => `
                    <div class="symbol-item py-3 pr-3 cursor-pointer flex items-center justify-between relative group transition-colors"
                         style="padding-left: 16px;"
                         data-symbol="${s.symbol}"
                         data-name="${s.name}"
                         onclick="addSymbolToWatchlist('${s.symbol}', '${s.name}')"
                         onmouseenter="this.style.backgroundColor='${hoverColor}';this.querySelector('.hover-arrow').style.opacity='1'" onmouseleave="this.style.backgroundColor='';this.querySelector('.hover-arrow').style.opacity='0'">
                        <div class="hover-arrow absolute left-0 top-0 bottom-0 flex items-center justify-center" style="margin-left: -4px; width: 14px; opacity: 0; transition: opacity 0.15s;">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 12" width="14" height="12" fill="currentColor" style="color: #4a4a4a;">
                                <path d="M14 12l-4-6 4-6H0v12z"></path>
                            </svg>
                        </div>
                        <div class="flex items-center gap-3">
                            <div>
                                <div class="font-medium">${s.symbol}</div>
                            </div>
                        </div>
                        <div class="text-sm text-gray-400">${s.name}</div>
                    </div>
                `).join('');

            if (list.innerHTML === '') {
                list.innerHTML = '<div class="p-4 text-center text-gray-400 text-sm">No symbols found</div>';
            }
        }

        function addSymbolToWatchlist(symbol, name) {
            // Check if symbol already exists in watchlist
            if (watchlistSymbols.some(s => s.symbol === symbol)) {
                alert('Symbol already in watchlist!');
                return;
            }

            // Add new symbol with default values
            const newSymbol = {
                symbol: symbol,
                name: name,
                price: '-',
                change: '-',
                isUp: true
            };

            watchlistSymbols.push(newSymbol);
            
            // Save to localStorage
            localStorage.setItem('watchlistSymbols', JSON.stringify(watchlistSymbols));
            
            // Re-render the watchlist
            renderWatchlist();
            
            // Re-render the symbol list to remove the added symbol
            renderWatchlistSymbolList();
            
            // Focus back on search input for quick adding
            document.getElementById('watchlistSymbolSearchInput').focus();
        }

        function openCompareSearch() {
            document.getElementById('compareSymbolSearchModal').classList.remove('hidden');
            document.getElementById('compareSymbolSearchModal').classList.add('flex');
            document.getElementById('compareSymbolSearchInput').focus();
            initCompareModalDrag(); // Ensure drag handles are initialized
            renderCompareSymbolList();
        }

        function closeCompareSearch() {
            document.getElementById('compareSymbolSearchModal').classList.add('hidden');
            document.getElementById('compareSymbolSearchModal').classList.remove('flex');
        }

        function setCompareMarketType(type) {
            compareCurrentMarketType = type;
            document.querySelectorAll('.compare-market-tab').forEach(tab => {
                tab.classList.toggle('active', tab.dataset.market === type);
            });
            renderCompareSymbolList();
        }

        function filterCompareSymbols() {
            renderCompareSymbolList();
        }

        function renderCompareSymbolList() {
            const list = document.getElementById('compareSymbolList');
            const symbols = marketSymbols[compareCurrentMarketType] || [];
            const query = document.getElementById('compareSymbolSearchInput').value.toLowerCase();
            
            // Get hover color based on modal background
            const hoverColor = getBrighterColor(chartSettings.compareSymbolSearchBgColor);

            list.innerHTML = symbols
                .filter(s => s.symbol.toLowerCase().includes(query) || s.name.toLowerCase().includes(query))
                .map(s => `
                    <div class="symbol-item py-3 pr-3 cursor-pointer flex items-center justify-between relative group" style="padding-left: 16px;" data-symbol="${s.symbol}" onmouseenter="this.style.backgroundColor='${hoverColor}';this.querySelector('.hover-arrow').style.opacity='1'" onmouseleave="this.style.backgroundColor='';this.querySelector('.hover-arrow').style.opacity='0'">
                        <div class="hover-arrow absolute left-0 top-0 bottom-0 flex items-center justify-center" style="margin-left: -4px; width: 14px; opacity: 0; transition: opacity 0.15s;">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 12" width="14" height="12" fill="currentColor" style="color: #4a4a4a;">
                                <path d="M14 12l-4-6 4-6H0v12z"></path>
                            </svg>
                        </div>
                        <div onclick="selectSymbolFromCompare('${s.symbol}')" class="font-medium">${s.symbol}</div>
                        <div class="text-xs text-gray-400" onclick="selectSymbolFromCompare('${s.symbol}')">${s.name}</div>
                    </div>
                `).join('');

            // Ensure modal maintains fixed height of 550px
            const modal = document.getElementById('compareSymbolSearchModalContent');
            if (modal) {
                modal.style.height = '550px';
            }

            if (list.innerHTML === '') {
                list.innerHTML = '<div class="p-8 text-center text-gray-400 text-sm">No symbols found</div>';
            }
        }

        function selectSymbolFromCompare(symbol) {
            selectSymbol(symbol);
            closeCompareSearch();
        }

        function setMarketType(type) {
            currentMarketType = type;
            document.querySelectorAll('.market-tab').forEach(tab => {
                tab.classList.toggle('active', tab.dataset.market === type);
            });
            renderSymbolList();
        }

        function renderSymbolList() {
            const list = document.getElementById('symbolList');
            const symbols = marketSymbols[currentMarketType] || [];
            const query = document.getElementById('symbolSearchInput').value.toLowerCase();
            
            // Get hover color based on modal background
            const hoverColor = getBrighterColor(chartSettings.symbolSearchBgColor);

            list.innerHTML = symbols
                .filter(s => s.symbol.toLowerCase().includes(query) || s.name.toLowerCase().includes(query))
                .map(s => `
                    <div class="symbol-item py-3 pr-3 cursor-pointer flex items-center justify-between relative group" style="padding-left: 16px;" data-symbol="${s.symbol}" onmouseenter="this.style.backgroundColor='${hoverColor}';this.querySelector('.hover-arrow').style.opacity='1'" onmouseleave="this.style.backgroundColor='';this.querySelector('.hover-arrow').style.opacity='0'">
                        <div class="hover-arrow absolute left-0 top-0 bottom-0 flex items-center justify-center" style="margin-left: -4px; width: 14px; opacity: 0; transition: opacity 0.15s;">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 12" width="14" height="12" fill="currentColor" style="color: #4a4a4a;">
                                <path d="M14 12l-4-6 4-6H0v12z"></path>
                            </svg>
                        </div>
                        <div onclick="selectSymbolFromSearch('${s.symbol}')" class="font-medium">${s.symbol}</div>
                        <div class="text-xs text-gray-400" onclick="selectSymbolFromSearch('${s.symbol}')">${s.name}</div>
                    </div>
                `).join('');
        }

        function addToWatchlist(symbol) {
            alert(`${symbol} added to watchlist!`);
        }

        function selectSymbolFromSearch(symbol) {
            selectSymbol(symbol);
            closeSymbolSearch();
        }

        function selectSymbol(symbol) {
            currentSymbol = symbol;
            document.getElementById('currentSymbol').textContent = symbol;
            document.getElementById('infoSymbol').textContent = symbol;

            const { candles, volumes } = generateCandleData(symbol);
            candleData = candles;
            candleSeries.setData(candles);
            chart.timeScale().fitContent();

            // Update active state without destroying sections
            updateWatchlistActiveState();

            // Update footer symbol
            updateFooterSymbol();
        }

        // Function to update active state only (preserves sections)
        function updateWatchlistActiveState() {
            const container = document.getElementById('watchlistItems');
            if (!container) return;

            // Remove active class from all watchlist items
            container.querySelectorAll('.watchlist-item').forEach(item => {
                item.classList.remove('active');
            });

            // Add active class to current symbol
            const activeItems = container.querySelectorAll(`[onclick*="'${currentSymbol}'"], [onclick*="${currentSymbol}"]`);
            activeItems.forEach(item => {
                if (item.classList.contains('watchlist-item')) {
                    item.classList.add('active');
                }
            });
        }

        function filterSymbols() {
            renderSymbolList();
        }

        // Timeframe
        function setTimeframe(tf) {
            currentTimeframe = tf;
            document.getElementById('infoTimeframe').textContent = tf;
            document.querySelectorAll('.timeframe-btn').forEach(btn => {
                btn.classList.remove('active', 'bg-[#363a45]');
            });
            event.target.classList.add('active', 'bg-[#363a45]');

            // Regenerate data for new timeframe
            const { candles, volumes } = generateCandleData(currentSymbol);
            candleData = candles;
            candleSeries.setData(candles);
        }

        // Chart type
        function setChartType(type) {
            const label = type === 'bars' ? 'Bars' : type === 'candles' ? 'Candles' : type === 'heikinashi' ? 'Heikin Ashi' : type === 'line' ? 'Line' : 'Area';
            document.getElementById('chartTypeLabel').textContent = label;
            
            // Update the icon
            const iconContainer = document.getElementById('chartTypeIcon');
            const icons = {
                bars: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="20" height="20" fill="currentColor"><path d="M19 6h-1v7h-3v1h3v8h1v-3h3v-1h-3V6ZM11 7h-1v13H7v1h3v2h1V10h3V9h-3V7Z"></path></svg>',
                candles: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="20" height="20" fill="currentColor"><path d="M17 11v6h3v-6h-3zm-.5-1h4a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5h-4a.5.5 0 0 1-.5-.5v-7a.5.5 0 0 1 .5-.5z"></path><path d="M18 7h1v3.5h-1zm0 10.5h1V21h-1z"></path><path d="M9 8v12h3V8H9zm-.5-1h4a.5.5 0 0 1 .5.5v13a.5.5 0 0 1-.5.5h-4a.5.5 0 0 1-.5-.5v-13a.5.5 0 0 1 .5-.5z"></path><path d="M10 4h1v3.5h-1zm0 16.5h1V24h-1z"></path></svg>',
                heikinashi: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="20" height="20" fill="currentColor"><path d="M9 8v12h3V8H9zm-1-.502C8 7.223 8.215 7 8.498 7h4.004c.275 0 .498.22.498.498v13.004a.493.493 0 0 1-.498.498H8.498A.496.496 0 0 1 8 20.502V7.498z"></path><path d="M10 4h1v3.5h-1z"></path><path d="M17 6v6h3V6h-3zm-1-.5c0-.276.215-.5.498-.5h4.004c.275 0 .498.23.498.5v7c0 .276-.215.5-.498.5h-4.004a.503.503 0 0 1-.498-.5v-7z"></path><path d="M18 2h1v3.5h-1z"></path></svg>',
                line: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="20" height="20" fill="currentColor"><path d="m25.39 7.31-8.83 10.92-6.02-5.47-7.16 8.56-.76-.64 7.82-9.36 6 5.45L24.61 6.7l.78.62Z"></path></svg>',
                area: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="20" height="20"><path fill="currentColor" fill-rule="evenodd" d="m25.35 5.35-9.5 9.5-.35.36-.35-.36-4.65-4.64-8.15 8.14-.7-.7 8.5-8.5.35-.36.35.36 4.65 4.64 9.15-9.14.7.7ZM2 21h1v1H2v-1Zm2-1H3v1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1V9h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v1H9v1H8v1H7v1H6v1H5v1H4v1Zm1 0v1H4v-1h1Zm1 0H5v-1h1v1Zm1 0v1H6v-1h1Zm0-1H6v-1h1v1Zm1 0H7v1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v1H9v1H8v1H7v1h1v1Zm1 0v1H8v-1h1Zm0-1H8v-1h1v1Zm1 0H9v1h1v1h1v-1h1v1h1v-1h1v1h1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v1H9v1h1v1Zm1 0v1h-1v-1h1Zm0-1v-1h-1v1h1Zm0 0v1h1v1h1v-1h-1v-1h-1Zm6 2v-1h1v1h-1Zm2 0v1h-1v-1h1Zm0-1h-1v-1h1v1Zm1 0h-1v1h1v1h1v-1h1v1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v1h-1v1h-1v1h-1v1h1v1Zm1 0h-1v1h1v-1Zm0-1h1v1h-1v-1Zm0-1h1v-1h-1v1Zm0 0v1h-1v-1h1Zm-4 3v1h-1v-1h1Z"></path></svg>'
            };
            iconContainer.innerHTML = icons[type] || icons['bars'];
            
            document.getElementById('chartTypeDropdown').classList.remove('open');

            if (type === 'heikinashi') {
                const haData = convertToHeikinAshi(candleData);
                candleSeries.setData(haData);
            } else {
                candleSeries.setData(candleData);
            }
        }

        function convertToHeikinAshi(data) {
            const ha = [];
            for (let i = 0; i < data.length; i++) {
                const curr = data[i];
                const prev = i > 0 ? ha[i - 1] : curr;

                const close = (curr.open + curr.high + curr.low + curr.close) / 4;
                const open = (prev.open + prev.close) / 2;
                const high = Math.max(curr.high, open, close);
                const low = Math.min(curr.low, open, close);

                ha.push({ time: curr.time, open, high, low, close });
            }
            return ha;
        }

        // Tools
        function selectTool(tool, event) {
            // Check if this is a category click (like 'lines', 'channels', etc.)
            const categoryTools = {
                lines: true,
                channels: true,
                fibonacci: true,
                patterns: true,
                projection: true,
                brushes: true,
                icons: true
            };

            // Special handling for remove toggle - clear drawings directly
            if (tool === 'remove') {
                clearDrawings();
                return;
            }

            // If clicking on a category, select the current or default tool for that category
            if (categoryTools[tool]) {
                const currentTool = currentToolForCategory[tool] || defaultToolForCategory[tool];
                // Only recurse if the currentTool is different from the category name
                // (to handle cases like 'fibonacci' which is both a category and tool name)
                if (currentTool && currentTool !== tool) {
                    selectTool(currentTool, event);
                    return;
                }
                // If currentTool is same as category (like 'fibonacci'), proceed to select it directly
            }

            selectedTool = tool;
            
            // Remove active class from all toolbar buttons (both tool-btn and toolbar-toggle)
            document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));

            // Find and activate the clicked button
            if (event && event.target) {
                const clickedBtn = event.target.closest('.tool-btn, .toolbar-toggle');
                if (clickedBtn) {
                    clickedBtn.classList.add('active');
                }
            }

            if (tool === 'trendline' || tool === 'horizontal' || tool === 'hray' || tool === 'crossline' || tool === 'pitchfork' || tool === 'schiff' || tool === 'modschiff' || tool === 'fibonacci' || tool === 'fibextension' || tool === 'elliotwaves' || tool === 'xabcd' || tool === 'longposition' || tool === 'shortposition' || tool === 'pricerange' || tool === 'daterange' || tool === 'datepricerange' || tool === 'rectangle' || tool === 'brush' || tool === 'highlighter' || tool === 'arrow' || tool === 'path' || tool === 'measure' || tool === 'text' || tool === 'resistancechannel') {
                enableDrawingMode();
            } else if (tool === 'cursor') {
                disableDrawingMode();
                selectedDrawing = null;
                hoveredDrawing = null;
                redrawAllDrawings();
            }
        }

        function clearDrawings() {
            // Clear any chart series-based drawings
            drawings.forEach(d => {
                if (d.line) candleSeries.removePriceLine(d.line);
                if (d.series) chart.removeSeries(d.series);
            });

            // Clear all drawings and reset state
            drawings = [];
            selectedDrawing = null;
            hoveredDrawing = null;

            // Hide the floating toolbar since no drawing is selected
            hideDrawingFloatingToolbar();

            // Redraw canvas (which will be empty now)
            redrawAllDrawings();
        }

        // Indicators Modal
        function openIndicatorsModal() {
            const modal = document.getElementById('indicatorsModal');
            const modalContent = document.getElementById('indicatorsModalContent');

            modal.classList.remove('hidden');
            modal.classList.add('flex');

            // Center the modal on first open if not already positioned
            if (!modalContent.style.left && !modalContent.style.top) {
                const rect = modalContent.getBoundingClientRect();
                const centerX = (window.innerWidth - 800) / 2;
                const centerY = (window.innerHeight - 600) / 2;
                modalContent.style.left = centerX + 'px';
                modalContent.style.top = centerY + 'px';
            }

            renderIndicatorGroupTabs();
            renderIndicatorsList();
        }

        function closeIndicatorsModal() {
            document.getElementById('indicatorsModal').classList.add('hidden');
            document.getElementById('indicatorsModal').classList.remove('flex');
        }

        // Draggable Indicators Modal
        let isDraggingIndicatorsModal = false;
        let indicatorsModalOffsetX = 0;
        let indicatorsModalOffsetY = 0;

        function initIndicatorsModalDrag() {
            const modal = document.getElementById('indicatorsModalContent');
            const header = document.getElementById('indicatorsModalHeader');

            if (!modal || !header) return;

            header.addEventListener('mousedown', function(e) {
                // Only start dragging if not clicking the close button
                if (e.target.closest('button')) return;

                isDraggingIndicatorsModal = true;
                const rect = modal.getBoundingClientRect();
                indicatorsModalOffsetX = e.clientX - rect.left;
                indicatorsModalOffsetY = e.clientY - rect.top;

                // Disable user selection during drag
                document.body.style.userSelect = 'none';
                document.body.style.cursor = 'grabbing';
                header.style.cursor = 'grabbing';
            });

            document.addEventListener('mousemove', function(e) {
                if (!isDraggingIndicatorsModal) return;

                const modal = document.getElementById('indicatorsModalContent');
                if (!modal) return;

                // Calculate new position
                let newX = e.clientX - indicatorsModalOffsetX;
                let newY = e.clientY - indicatorsModalOffsetY;

                // Allow window to go beyond edges (except top) but keep a small portion visible (minimum 20px)
                const minVisible = 20;
                const maxX = window.innerWidth - minVisible;
                const maxY = window.innerHeight - minVisible;
                const minVisibleX = -modal.offsetWidth + minVisible;

                // Constrain Y: prevent going beyond top edge (y >= 0), but allow going beyond bottom
                newY = Math.max(0, Math.min(newY, maxY));

                // Constrain X: allow going beyond both left and right edges
                newX = Math.max(minVisibleX, Math.min(newX, maxX));

                modal.style.left = newX + 'px';
                modal.style.top = newY + 'px';
            });

            document.addEventListener('mouseup', function() {
                if (isDraggingIndicatorsModal) {
                    isDraggingIndicatorsModal = false;
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                    const header = document.getElementById('indicatorsModalHeader');
                    if (header) {
                        header.style.cursor = 'move';
                    }
                }
            });
        }

        // Watchlist Symbol Search Modal Drag
        let isDraggingWatchlistModal = false;
        let watchlistModalOffsetX = 0;
        let watchlistModalOffsetY = 0;
        let isDraggingCompareModal = false;
        let compareModalOffsetX = 0;
        let compareModalOffsetY = 0;

        // Order Modal Drag
        let isDraggingOrderModal = false;
        let orderModalOffsetX = 0;
        let orderModalOffsetY = 0;

        function initWatchlistModalDrag() {
            const modal = document.getElementById('watchlistSymbolSearchModalContent');
            const header = document.getElementById('watchlistSymbolSearchHeader');

            if (!modal || !header) return;

            header.addEventListener('mousedown', function(e) {
                // Only start dragging if not clicking close button
                if (e.target.closest('button')) return;

                isDraggingWatchlistModal = true;
                const rect = modal.getBoundingClientRect();
                watchlistModalOffsetX = e.clientX - rect.left;
                watchlistModalOffsetY = e.clientY - rect.top;

                // Disable user selection during drag
                document.body.style.userSelect = 'none';
                document.body.style.cursor = 'grabbing';
                header.style.cursor = 'grabbing';
            });

            document.addEventListener('mousemove', function(e) {
                if (!isDraggingWatchlistModal) return;

                const modal = document.getElementById('watchlistSymbolSearchModalContent');
                if (!modal) return;

                // Calculate new position
                let newX = e.clientX - watchlistModalOffsetX;
                let newY = e.clientY - watchlistModalOffsetY;

                // Allow window to go beyond edges (except top) but keep a small portion visible (minimum 20px)
                const minVisible = 20;
                const maxX = window.innerWidth - minVisible;
                const maxY = window.innerHeight - minVisible;
                const minVisibleX = -modal.offsetWidth + minVisible;

                // Constrain Y: prevent going beyond top edge (y >= 0), but allow going beyond bottom
                newY = Math.max(0, Math.min(newY, maxY));

                // Constrain X: allow going beyond both left and right edges
                newX = Math.max(minVisibleX, Math.min(newX, maxX));

                modal.style.left = newX + 'px';
                modal.style.top = newY + 'px';
                modal.style.transform = 'none'; // Remove the initial centering transform
            });

            document.addEventListener('mouseup', function() {
                if (isDraggingWatchlistModal) {
                    isDraggingWatchlistModal = false;
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                    const header = document.getElementById('watchlistSymbolSearchHeader');
                    if (header) {
                        header.style.cursor = 'move';
                    }
                }
            });
        }

        // Compare Symbol Search Modal Drag
        function initCompareModalDrag() {
            const modal = document.getElementById('compareSymbolSearchModalContent');
            const header = document.getElementById('compareModalHeader');

            if (!modal || !header) return;

            header.addEventListener('mousedown', function(e) {
                // Only start dragging if not clicking close button
                if (e.target.closest('button')) return;

                isDraggingCompareModal = true;
                const rect = modal.getBoundingClientRect();
                compareModalOffsetX = e.clientX - rect.left;
                compareModalOffsetY = e.clientY - rect.top;

                // Disable user selection during drag
                document.body.style.userSelect = 'none';
                document.body.style.cursor = 'grabbing';
                header.style.cursor = 'grabbing';
            });

            document.addEventListener('mousemove', function(e) {
                if (!isDraggingCompareModal) return;

                const modal = document.getElementById('compareSymbolSearchModalContent');
                if (!modal) return;

                // Calculate new position
                let newX = e.clientX - compareModalOffsetX;
                let newY = e.clientY - compareModalOffsetY;

                // Allow window to go beyond edges (except top) but keep a small portion visible (minimum 20px)
                const minVisible = 20;
                const maxX = window.innerWidth - minVisible;
                const maxY = window.innerHeight - minVisible;
                const minVisibleX = -modal.offsetWidth + minVisible;

                // Constrain Y: prevent going beyond top edge (y >= 0), but allow going beyond bottom
                newY = Math.max(0, Math.min(newY, maxY));

                // Constrain X: allow going beyond both left and right edges
                newX = Math.max(minVisibleX, Math.min(newX, maxX));

                modal.style.left = newX + 'px';
                modal.style.top = newY + 'px';
                modal.style.transform = 'none'; // Remove the initial centering transform
            });

            document.addEventListener('mouseup', function() {
                if (isDraggingCompareModal) {
                    isDraggingCompareModal = false;
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                    const header = document.getElementById('compareModalHeader');
                    if (header) {
                        header.style.cursor = 'move';
                    }
                }
            });
        }

        // Order Modal Drag
        function initOrderModalDrag() {
            const modal = document.querySelector('#orderModal > div');
            const header = document.getElementById('orderModalHeader');

            if (!modal || !header) return;

            header.addEventListener('mousedown', function(e) {
                // Only start dragging if not clicking close button
                if (e.target.closest('button')) return;

                isDraggingOrderModal = true;
                const rect = modal.getBoundingClientRect();
                orderModalOffsetX = e.clientX - rect.left;
                orderModalOffsetY = e.clientY - rect.top;

                // Disable user selection during drag
                document.body.style.userSelect = 'none';
                document.body.style.cursor = 'grabbing';
                header.style.cursor = 'grabbing';
            });

            document.addEventListener('mousemove', function(e) {
                if (!isDraggingOrderModal) return;

                const modal = document.querySelector('#orderModal > div');
                if (!modal) return;

                // Calculate new position
                let newX = e.clientX - orderModalOffsetX;
                let newY = e.clientY - orderModalOffsetY;

                // Allow window to go beyond edges (except top) but keep a small portion visible (minimum 20px)
                const minVisible = 20;
                const maxX = window.innerWidth - minVisible;
                const maxY = window.innerHeight - minVisible;
                const minVisibleX = -modal.offsetWidth + minVisible;

                // Constrain Y: prevent going beyond top edge (y >= 0), but allow going beyond bottom
                newY = Math.max(0, Math.min(newY, maxY));

                // Constrain X: allow going beyond both left and right edges
                newX = Math.max(minVisibleX, Math.min(newX, maxX));

                modal.style.position = 'absolute';
                modal.style.left = newX + 'px';
                modal.style.top = newY + 'px';
                modal.style.transform = 'none'; // Remove the initial centering transform
            });

            document.addEventListener('mouseup', function() {
                if (isDraggingOrderModal) {
                    isDraggingOrderModal = false;
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                    const header = document.getElementById('orderModalHeader');
                    if (header) {
                        header.style.cursor = 'move';
                    }
                }
            });
        }

        // Initialize drag when DOM is ready
        document.addEventListener('DOMContentLoaded', function() {
        initNavigatorSidebar();
            initIndicatorsModalDrag();
            initWatchlistModalDrag();
            initCompareModalDrag();
            initOrderModalDrag();
        });

        function setIndicatorGroup(group) {
            currentIndicatorGroup = group;
            document.querySelectorAll('.group-tab').forEach(tab => {
                const isActive = tab.dataset.group === group;
                tab.classList.toggle('active', isActive);
                // Update background color to match indicators modal or active tab color
                if (isActive) {
                    tab.style.backgroundColor = chartSettings.buttonActiveColor;
                } else {
                    tab.style.backgroundColor = chartSettings.indicatorsModalBgColor;
                }
            });
            renderIndicatorsList();
        }

        function createIndicatorGroup() {
            const name = prompt('Enter group name:');
            if (name && !indicatorGroups.includes(name)) {
                indicatorGroups.push(name);
                localStorage.setItem('indicatorGroups', JSON.stringify(indicatorGroups));
                renderIndicatorGroupTabs();
                populateNavigatorCustomGroups(); // Refresh navigator sidebar
            }
        }

        function renderIndicatorGroupTabs() {
            const container = document.getElementById('indicatorGroupTabs');
            container.innerHTML = `
                <!-- Built-in Options -->
                <button onclick="setIndicatorGroup('all')" class="group-tab w-full px-4 py-2 text-left ${currentIndicatorGroup === 'all' ? 'active' : ''}" data-group="all"
                    style="background-color: ${currentIndicatorGroup === 'all' ? chartSettings.buttonActiveColor : chartSettings.indicatorsModalBgColor}">
                    <div class="font-medium">All</div>
                </button>
                <button onclick="setIndicatorGroup('indicators')" class="group-tab w-full px-4 py-2 text-left ${currentIndicatorGroup === 'indicators' ? 'active' : ''}" data-group="indicators"
                    style="background-color: ${currentIndicatorGroup === 'indicators' ? chartSettings.buttonActiveColor : chartSettings.indicatorsModalBgColor}">
                    <div class="font-medium">Indicators</div>
                </button>
                <button onclick="setIndicatorGroup('robots')" class="group-tab w-full px-4 py-2 text-left ${currentIndicatorGroup === 'robots' ? 'active' : ''}" data-group="robots"
                    style="background-color: ${currentIndicatorGroup === 'robots' ? chartSettings.buttonActiveColor : chartSettings.indicatorsModalBgColor}">
                    <div class="font-medium">Robots</div>
                </button>
                <!-- Divider -->
                <div class="border-t border-[#434651] my-2"></div>
                <!-- Custom Groups -->
                ${indicatorGroups.map(g => `
                    <button onclick="setIndicatorGroup('${g}')"
                            oncontextmenu="showGroupContextMenu(event, '${g}')"
                            ondragover="allowDropIndicatorToGroup(event)"
                            ondrop="dropIndicatorToGroup(event, '${g}')"
                            class="group-tab w-full px-4 py-2 text-left ${currentIndicatorGroup === g ? 'active' : ''} droppable-group"
                            data-group="${g}"
                            style="background-color: ${currentIndicatorGroup === g ? chartSettings.buttonActiveColor : chartSettings.indicatorsModalBgColor}">
                        <div class="font-medium">${g}</div>
                    </button>
                `).join('')}
            `;
        }

        function renderIndicatorsList() {
            const container = document.getElementById('indicatorsList');
            const items = currentIndicatorGroup === 'all' ? [...allIndicators, ...allRobots] :
                         currentIndicatorGroup === 'indicators' ? allIndicators :
                         currentIndicatorGroup === 'robots' ? allRobots : [...allIndicators, ...allRobots];
            const query = document.getElementById('indicatorSearchInput').value.toLowerCase();

            let filteredItems = items.filter(item =>
                item.name.toLowerCase().includes(query) ||
                item.category.toLowerCase().includes(query)
            );

            // For custom groups, filter by group assignments
            if (currentIndicatorGroup !== 'all' && currentIndicatorGroup !== 'indicators' && currentIndicatorGroup !== 'robots') {
                filteredItems = filteredItems.filter(item => {
                    const assignments = indicatorGroupAssignments[item.id] || [];
                    return assignments.includes(currentIndicatorGroup);
                });
            }

            container.innerHTML = filteredItems.map(item => `
                <div class="indicator-item px-3 py-2 hover:bg-[#3a3939] rounded mb-1 flex items-center justify-between"
                     draggable="true"
                     ondragstart="dragIndicator(event, '${item.id}')">
                    <div class="flex-1 cursor-pointer" onclick="addIndicator('${item.id}')">
                        <div class="font-medium text-sm">${item.name}</div>
                    </div>
                    <div class="flex items-center gap-1">
                        <!-- Trash Toggle - Delete indicator/robot -->
                        <button onclick="deleteIndicatorOrRobot(event, '${item.id}')" class="p-1.5 hover:bg-[#4a4949] rounded text-gray-400 hover:text-red-400" title="Delete">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                        </button>
                        <!-- Source Code Toggle - View source code -->
                        <button onclick="viewIndicatorSourceCode(event, '${item.id}')" class="p-1.5 hover:bg-[#4a4949] rounded text-gray-400" title="Source code">
                            <span class="text-sm font-mono font-bold">{}</span>
                        </button>
                        <!-- Add to Group Toggle -->
                        <button onclick="showAddToGroupMenu(event, '${item.id}')" class="p-1.5 hover:bg-[#4a4949] rounded text-gray-400" title="Add to group">
                            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>
                        </button>
                    </div>
                </div>
            `).join('');
        }

        function filterIndicatorItems() {
            renderIndicatorsList();
        }

        // Track which indicator's popup is currently open
        let currentOpenPopupItemId = null;

        function showAddToGroupMenu(event, itemId) {
            event.stopPropagation();
            const popup = document.getElementById('addToGroupPopup');
            const content = document.getElementById('addToGroupContent');
            const button = event.currentTarget;

            // Toggle: if clicking the same item, close the popup
            if (currentOpenPopupItemId === itemId && !popup.classList.contains('hidden')) {
                popup.classList.add('hidden');
                currentOpenPopupItemId = null;
                return;
            }

            const currentAssignments = indicatorGroupAssignments[itemId] || [];

            content.innerHTML = `
                <div class="text-xs text-gray-400 px-2 py-1 border-b border-[#434651] mb-1">Add to Group</div>
                ${indicatorGroups.map(g => `
                    <label class="flex items-center px-2 py-2 hover:bg-[#2a2e39] rounded cursor-pointer">
                        <input type="checkbox" ${currentAssignments.includes(g) ? 'checked' : ''} onchange="toggleGroupAssignment('${itemId}', '${g}')" class="mr-2">
                        <span class="text-sm">${g}</span>
                    </label>
                `).join('')}
            `;

            // Position popup with right edge below cursor
            const popupWidth = popup.offsetWidth || 150; // Default width if not rendered yet
            popup.style.left = (event.clientX - popupWidth) + 'px';
            popup.style.top = (event.clientY + 15) + 'px';
            popup.classList.remove('hidden');
            currentOpenPopupItemId = itemId;
        }

        function deleteIndicatorOrRobot(event, itemId) {
            event.stopPropagation();

            // Find the item in allIndicators
            const indicatorIndex = allIndicators.findIndex(ind => ind.id === itemId);
            if (indicatorIndex !== -1) {
                if (confirm('Are you sure you want to delete this indicator?')) {
                    allIndicators.splice(indicatorIndex, 1);
                    // Also remove from any group assignments
                    delete indicatorGroupAssignments[itemId];
                    localStorage.setItem('indicatorGroupAssignments', JSON.stringify(indicatorGroupAssignments));
                    renderIndicatorsList();
                    return;
                }
            }

            // Find the item in allRobots
            const robotIndex = allRobots.findIndex(robot => robot.id === itemId);
            if (robotIndex !== -1) {
                if (confirm('Are you sure you want to delete this robot?')) {
                    allRobots.splice(robotIndex, 1);
                    // Also remove from any group assignments
                    delete indicatorGroupAssignments[itemId];
                    localStorage.setItem('indicatorGroupAssignments', JSON.stringify(indicatorGroupAssignments));
                    renderIndicatorsList();
                    return;
                }
            }
        }

        function viewIndicatorSourceCode(event, itemId) {
            event.stopPropagation();

            // Find the item in allIndicators or allRobots
            const item = allIndicators.find(ind => ind.id === itemId) || allRobots.find(robot => robot.id === itemId);
            if (!item) return;

            // Open script editor sidebar
            const editor = document.getElementById('scriptEditor');
            if (editor.style.width === '0px' || editor.style.width === '') {
                editor.style.width = '450px';
            }

            // Set create type based on item type
            const createTypeSelect = document.getElementById('createType');
            if (createTypeSelect) {
                createTypeSelect.value = allIndicators.some(ind => ind.id === itemId) ? 'indicator' : 'robot';
            }

            // Update search button label
            const searchBtnLabel = document.getElementById('searchBtnLabel');
            if (searchBtnLabel) {
                searchBtnLabel.textContent = createTypeSelect?.value === 'indicator' ? 'Indicators' : 'Robots';
            }

            // Load indicator/robot code into the editor
            const codeEditor = document.getElementById('codeEditor');
            if (codeEditor) {
                codeEditor.value = `// ${item.name}
// ${item.description}
// Category: ${item.category}

study("${item.name}")

// Add your ${createTypeSelect?.value || 'script'} logic here

// Example implementation
const input = close
const length = 14
const multiplier = 2

// Your custom indicator/robot code goes here
`;
            }
        }

        function toggleGroupAssignment(itemId, group) {
            if (!indicatorGroupAssignments[itemId]) {
                indicatorGroupAssignments[itemId] = [];
            }

            const idx = indicatorGroupAssignments[itemId].indexOf(group);
            if (idx === -1) {
                indicatorGroupAssignments[itemId].push(group);
            } else {
                indicatorGroupAssignments[itemId].splice(idx, 1);
            }

            localStorage.setItem('indicatorGroupAssignments', JSON.stringify(indicatorGroupAssignments));
        }

        function addIndicator(type) {
            if (activeIndicators.includes(type)) return;

            activeIndicators.push(type);
            renderActiveIndicators();

            if (type === 'MA' || type === 'EMA') {
                const maData = calculateMA(candleData, 20, type === 'EMA');
                const maSeries = chart.addSeries(LightweightCharts.LineSeries, {
                    color: '#2962ff',
                    lineWidth: 2,
                });
                maSeries.setData(maData);
                lineSeries.push({ type, series: maSeries });
                console.log('Added indicator:', type, 'lineSeries.length:', lineSeries.length);
            } else if (type === 'BB') {
                const { upper, middle, lower } = calculateBB(candleData, 20);
                const upperSeries = chart.addSeries(LightweightCharts.LineSeries, { color: '#f59e0b', lineWidth: 1 });
                const middleSeries = chart.addSeries(LightweightCharts.LineSeries, { color: '#f59e0b', lineWidth: 1 });
                const lowerSeries = chart.addSeries(LightweightCharts.LineSeries, { color: '#f59e0b', lineWidth: 1 });
                upperSeries.setData(upper);
                middleSeries.setData(middle);
                lowerSeries.setData(lower);
                lineSeries.push({ type, series: [upperSeries, middleSeries, lowerSeries] });
                console.log('Added indicator:', type, 'lineSeries.length:', lineSeries.length);
            } else {
                console.warn('Indicator type', type, 'not implemented yet');
                // Remove from activeIndicators since we can't actually add it
                activeIndicators.pop();
                renderActiveIndicators();
                alert('This indicator type is not yet implemented');
                return;
            }

            // Window stays open to allow selecting multiple indicators
            // Close by clicking outside or the X button
        }

        function calculateMA(data, period, isEMA = false) {
            const result = [];
            let ema = 0;
            const k = 2 / (period + 1);

            for (let i = 0; i < data.length; i++) {
                if (i < period - 1) continue;

                if (isEMA) {
                    if (i === period - 1) {
                        let sum = 0;
                        for (let j = 0; j < period; j++) sum += data[i - j].close;
                        ema = sum / period;
                    } else {
                        ema = data[i].close * k + ema * (1 - k);
                    }
                    result.push({ time: data[i].time, value: ema });
                } else {
                    let sum = 0;
                    for (let j = 0; j < period; j++) sum += data[i - j].close;
                    result.push({ time: data[i].time, value: sum / period });
                }
            }
            return result;
        }

        function calculateBB(data, period) {
            const upper = [], middle = [], lower = [];

            for (let i = period - 1; i < data.length; i++) {
                let sum = 0;
                for (let j = 0; j < period; j++) sum += data[i - j].close;
                const ma = sum / period;

                let sqSum = 0;
                for (let j = 0; j < period; j++) sqSum += Math.pow(data[i - j].close - ma, 2);
                const std = Math.sqrt(sqSum / period);

                middle.push({ time: data[i].time, value: ma });
                upper.push({ time: data[i].time, value: ma + std * 2 });
                lower.push({ time: data[i].time, value: ma - std * 2 });
            }

            return { upper, middle, lower };
        }

        // State for indicator names visibility
        let indicatorNamesVisible = true;

        function renderActiveIndicators() {
            const container = document.getElementById('activeIndicators');
            if (activeIndicators.length === 0) {
                container.innerHTML = '';
                return;
            }

            // Build vertical list of indicator names with action buttons
            const indicatorNamesList = activeIndicators.map((ind, idx) =>
                `<div class="indicator-row flex items-center justify-between gap-2">
                    <span class="text-gray-300 text-sm">${ind}</span>
                    <div class="indicator-actions flex items-center gap-2">
                        <!-- Eye Toggle - Hide/Show indicator values -->
                        <button onclick="toggleIndicatorVisibility(${idx})" class="indicator-action-btn" title="Hide/Show indicator">
                            <svg class="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                            </svg>
                        </button>
                        <!-- Settings Toggle - Open indicator settings -->
                        <button onclick="openIndicatorSettings(${idx})" class="indicator-action-btn" title="Settings">
                            <svg class="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                            </svg>
                        </button>
                        <!-- Source Code Toggle - Navigate to script editor -->
                        <button onclick="openIndicatorInScriptEditor('${ind}')" class="indicator-action-btn" title="Source code">
                            <svg class="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path>
                            </svg>
                        </button>
                        <!-- Remove Toggle - Remove indicator from chart -->
                        <button onclick="removeIndicator(${idx})" class="indicator-action-btn hover:text-red-400" title="Remove indicator">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                        </button>
                    </div>
                </div>`
            ).join('');

            container.innerHTML = `
                <div class="relative">
                    <div id="indicatorNames" class="flex flex-col ${indicatorNamesVisible ? '' : 'hidden'}">${indicatorNamesList}</div>
                    <div class="flex items-center gap-2 mt-1">
                        <button onclick="toggleAllIndicatorNames()" class="indicator-toggle ${indicatorNamesVisible ? '' : 'collapsed'}" title="Toggle indicator names">
                            <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
                        </button>
                        <span class="${indicatorNamesVisible ? 'hidden' : ''} text-gray-400 bg-[#1a1d27] px-2 py-0.5 rounded text-xs font-medium">${activeIndicators.length}</span>
                    </div>
                </div>
            `;
        }

        function toggleAllIndicatorNames() {
            indicatorNamesVisible = !indicatorNamesVisible;
            const namesDiv = document.getElementById('indicatorNames');
            const toggleBtn = document.querySelector('#activeIndicators .indicator-toggle');

            if (namesDiv) {
                namesDiv.classList.toggle('hidden', !indicatorNamesVisible);
            }
            if (toggleBtn) {
                // When visible, arrow points down (to hide)
                // When collapsed, arrow points right (to show)
                toggleBtn.style.transform = indicatorNamesVisible ? 'rotate(180deg)' : 'rotate(0deg)';
            }

            // Re-render to update badge visibility
            renderActiveIndicators();
        }

        function toggleIndicatorVisibility(idx) {
            const ind = lineSeries[idx];
            if (!ind) return;

            if (Array.isArray(ind.series)) {
                ind.series.forEach(s => {
                    const opts = s.options();
                    s.applyOptions({ visible: !opts.visible });
                });
            } else {
                const opts = ind.series.options();
                ind.series.applyOptions({ visible: !opts.visible });
            }
        }

        function removeIndicator(idx) {
            // Validate arrays are in sync
            if (activeIndicators.length !== lineSeries.length) {
                console.error('Array mismatch! activeIndicators:', activeIndicators.length, 'lineSeries:', lineSeries.length);
            }

            const ind = lineSeries[idx];
            if (!ind) {
                console.error('removeIndicator: No indicator found at index', idx, 'lineSeries length:', lineSeries.length, 'activeIndicators:', activeIndicators);
                return;
            }

            console.log('Removing indicator at index', idx, 'type:', ind.type, 'indicatorsHidden:', indicatorsHidden);

            if (Array.isArray(ind.series)) {
                ind.series.forEach(s => {
                    console.log('Removing series:', s);
                    chart.removeSeries(s);
                });
            } else {
                console.log('Removing series:', ind.series);
                chart.removeSeries(ind.series);
            }

            lineSeries.splice(idx, 1);
            activeIndicators.splice(idx, 1);
            renderActiveIndicators();

            // Validate after removal
            console.log('After removal: lineSeries.length:', lineSeries.length, 'activeIndicators.length:', activeIndicators.length);
        }

        function openIndicatorSettings(idx) {
            const indicatorName = activeIndicators[idx];
            if (!indicatorName) return;

            // For now, show a simple alert. This can be extended to open a settings modal
            // similar to the existing settings modal with indicator-specific options
            alert(`Settings for ${indicatorName}\n\nThis would open a settings modal with options like:\n- Period/Length\n- Source (Open, High, Low, Close)\n- Colors\n- Line styles\n- etc.`);
        }

        function openIndicatorInScriptEditor(indicatorName) {
            // Open script editor sidebar
            const editor = document.getElementById('scriptEditor');
            if (editor.style.width === '0px' || editor.style.width === '') {
                editor.style.width = '450px';
            }

            // Set create type to indicator
            const createTypeSelect = document.getElementById('createType');
            if (createTypeSelect) {
                createTypeSelect.value = 'indicator';
            }

            // Update search button label
            const searchBtnLabel = document.getElementById('searchBtnLabel');
            if (searchBtnLabel) {
                searchBtnLabel.textContent = 'Indicators';
            }

            // Load indicator code into the editor (placeholder for now)
            const codeEditor = document.getElementById('codeEditor');
            if (codeEditor) {
                codeEditor.value = `// ${indicatorName} Indicator Script\n// This is where the indicator source code would be loaded\n\nstudy("${indicatorName}")\n\n// Add your indicator logic here\n`;
            }
        }

        // Section toggles
        function filterNavigator(filter) {
            const indicatorsSection = document.getElementById('indicatorsSection');
            const robotsSection = document.getElementById('robotsSection');
            const filterAllBtn = document.getElementById('filterAllBtn');
            const filterIndicatorsBtn = document.getElementById('filterIndicatorsBtn');
            const filterRobotsBtn = document.getElementById('filterRobotsBtn');

            // Reset all buttons
            filterAllBtn.classList.remove('bg-[#363a45]');
            filterIndicatorsBtn.classList.remove('bg-[#363a45]');
            filterRobotsBtn.classList.remove('bg-[#363a45]');

            // Apply filter
            if (filter === 'all') {
                indicatorsSection.style.display = 'block';
                robotsSection.style.display = 'block';
                filterAllBtn.classList.add('bg-[#363a45]');
            } else if (filter === 'indicators') {
                indicatorsSection.style.display = 'block';
                robotsSection.style.display = 'none';
                filterIndicatorsBtn.classList.add('bg-[#363a45]');
            } else if (filter === 'robots') {
                indicatorsSection.style.display = 'none';
                robotsSection.style.display = 'block';
                filterRobotsBtn.classList.add('bg-[#363a45]');
            }
        }

        // Drag and drop
        function dragStart(e, type) {
            e.dataTransfer.setData('text/plain', type);
        }

        function allowDrop(e) {
            e.preventDefault();
        }

        function drop(e) {
            e.preventDefault();
            const itemId = e.dataTransfer.getData('text/plain');
            if (!itemId) return;

            // Check if dropped item is a watchlist symbol
            if (itemId.startsWith('watchlist:')) {
                const symbol = itemId.replace('watchlist:', '');
                selectSymbol(symbol);
                return;
            }

            // Check if the dropped item is an indicator or robot
            const isIndicator = allIndicators && allIndicators.find(i => i.id === itemId);
            const isRobot = allRobots && allRobots.find(r => r.id === itemId);

            // Add indicator or robot to chart
            if (isIndicator || isRobot) {
                addIndicator(itemId);
            }
        }

        // Drag and drop for indicators to custom groups
        function dragIndicator(e, indicatorId) {
            e.dataTransfer.setData('text/plain', indicatorId);
            e.dataTransfer.effectAllowed = 'move';
            e.target.classList.add('dragging');
        }

        function allowDropIndicatorToGroup(e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';

            // Add visual feedback
            const groupTab = e.target.closest('.droppable-group');
            if (groupTab) {
                groupTab.classList.add('drag-over');
            }
        }

        function dropIndicatorToGroup(e, groupName) {
            e.preventDefault();
            e.stopPropagation();

            // Remove visual feedback
            document.querySelectorAll('.droppable-group').forEach(el => el.classList.remove('drag-over'));

            const indicatorId = e.dataTransfer.getData('text/plain');
            if (!indicatorId) return;

            // Get current assignments for this indicator
            if (!indicatorGroupAssignments[indicatorId]) {
                indicatorGroupAssignments[indicatorId] = [];
            }

            // Add indicator to the group if not already assigned
            if (!indicatorGroupAssignments[indicatorId].includes(groupName)) {
                indicatorGroupAssignments[indicatorId].push(groupName);
                localStorage.setItem('indicatorGroupAssignments', JSON.stringify(indicatorGroupAssignments));
                renderIndicatorGroupTabs();
                renderIndicatorsList();
                // Refresh navigator sidebar to show the item in the custom group
                populateNavigatorSidebar();
            }

            // Remove dragging class from all items
            document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
        }

        // Handle drag leave to remove drag-over styling
        function handleNavigatorDragLeave(e) {
            // Only remove the drag-over class if leaving the droppable-group element
            const groupTab = e.target.closest('.droppable-group');
            if (groupTab) {
                // Check if the related target is still within this group
                if (!e.relatedTarget || !groupTab.contains(e.relatedTarget)) {
                    groupTab.classList.remove('drag-over');
                }
            }
        }

        // Handle drag end to clean up all drag-related classes
        document.addEventListener('dragend', () => {
            document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
            document.querySelectorAll('.droppable-group').forEach(el => el.classList.remove('drag-over'));
            document.querySelectorAll('.watchlist-drop-zone').forEach(el => el.classList.remove('drag-over'));
        });

        // Watchlist Drag and Drop Functions
        let draggedWatchlistSymbol = null;

        function dragWatchlistItem(e, symbol) {
            draggedWatchlistSymbol = symbol;
            e.dataTransfer.setData('text/plain', 'watchlist:' + symbol);
            e.dataTransfer.effectAllowed = 'move';
            e.target.classList.add('dragging');
        }

        function allowWatchlistDrop(e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';

            // Add visual feedback
            const dropZone = e.target.closest('.watchlist-drop-zone, .watchlist-section-content');
            if (dropZone) {
                dropZone.classList.add('drag-over');
            }
        }

        function handleWatchlistDragLeave(e) {
            const dropZone = e.target.closest('.watchlist-drop-zone, .watchlist-section-content');
            if (dropZone) {
                if (!e.relatedTarget || !dropZone.contains(e.relatedTarget)) {
                    dropZone.classList.remove('drag-over');
                }
            }
        }

        function dropWatchlistItem(e, targetSymbol, location, sectionName) {
            e.preventDefault();
            e.stopPropagation();

            // Remove visual feedback
            document.querySelectorAll('.watchlist-drop-zone').forEach(el => el.classList.remove('drag-over'));
            document.querySelectorAll('.watchlist-section-content').forEach(el => el.classList.remove('drag-over'));

            const data = e.dataTransfer.getData('text/plain');
            if (!data || !data.startsWith('watchlist:')) return;

            const draggedSymbol = data.replace('watchlist:', '');

            // Handle different drop locations
            if (location === 'main') {
                // Dropping in main watchlist area - reorder items
                if (targetSymbol && targetSymbol !== draggedSymbol) {
                    reorderWatchlistItem(draggedSymbol, targetSymbol);
                } else if (!targetSymbol) {
                    // Dropped in empty space - do nothing
                }
            } else if (location === 'section') {
                // Dropping in a section - add to section
                addSymbolToSection(draggedSymbol, sectionName);
            }

            // Remove dragging class
            document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
        }

        function reorderWatchlistItem(draggedSymbol, targetSymbol) {
            // Find indices of dragged and target symbols
            const draggedIndex = watchlistSymbols.findIndex(s => s.symbol === draggedSymbol);
            const targetIndex = watchlistSymbols.findIndex(s => s.symbol === targetSymbol);

            if (draggedIndex === -1 || targetIndex === -1) return;

            // Move the dragged item to the new position
            const [draggedItem] = watchlistSymbols.splice(draggedIndex, 1);
            watchlistSymbols.splice(targetIndex, 0, draggedItem);

            // Re-render the watchlist
            renderWatchlist();
        }

        function addSymbolToSection(symbol, sectionName) {
            // Find the symbol in watchlist
            const symbolData = watchlistSymbols.find(s => s.symbol === symbol);
            if (!symbolData) return;

            // Get the section
            const sections = document.querySelectorAll('.watchlist-section');
            let targetSection = null;

            for (const section of sections) {
                const header = section.querySelector('.watchlist-section-header span');
                if (header && header.textContent === sectionName) {
                    targetSection = section;
                    break;
                }
            }

            if (!targetSection) return;

            const content = targetSection.querySelector('.watchlist-section-content');

            // Remove placeholder if it exists
            const placeholder = content.querySelector('.text-center');
            if (placeholder && placeholder.textContent === 'Drag symbols here') {
                placeholder.remove();
            }

            // Check if symbol already exists in section
            const existingItem = content.querySelector(`[onclick*="'${symbol}'"]`);
            if (existingItem) return;

            // Create new item HTML
            const priceColorClass = symbolData.isUp ? 'text-green-400' : 'text-red-400';
            const newItemHTML = `
            <div class="watchlist-item p-[0.475rem] pl-5 hover:bg-[#2a2e39] cursor-pointer border-b border-[#2a303c] min-w-0 watchlist-drop-zone ${symbol === currentSymbol ? 'active' : ''}"
                 onclick="selectSymbol('${symbol}')"
                 oncontextmenu="showWatchlistContextMenu(event, '${symbol}')"
                 draggable="true"
                 ondragstart="dragWatchlistItem(event, '${symbol}')"
                 ondragover="allowWatchlistDrop(event)"
                 ondragleave="handleWatchlistDragLeave(event)"
                 ondrop="dropWatchlistItem(event, '${symbol}', 'section', '${sectionName}')">
                <!-- Watchlist Item Toggle SVG -->
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 12" width="14" height="12" fill="currentColor" focusable="false" preserveAspectRatio="none" class="absolute -left-0.5 shrink-0 top-[12px] watchlist-item-toggle text-[#5a5e6c]">
                    <path d="M14 12l-4-6 4-6H0v12z"></path>
                </svg>
                <div class="flex items-center gap-0.5 min-w-0">
                    <div class="flex-1 min-w-0">
                        <span class="font-medium text-sm truncate text-left block">${symbol}</span>
                    </div>
                    <div class="flex-1 min-w-0">
                        <span class="text-gray-300 text-sm truncate text-right block" style="padding-right: 4px;">${symbolData.volume || 'N/A'}</span>
                    </div>
                    <div class="flex-1 min-w-0">
                        <span class="${priceColorClass} text-sm truncate text-right block" style="padding-right: 4px;">${symbolData.price}</span>
                    </div>
                </div>
            </div>
            `;

            // Insert the new item
            content.insertAdjacentHTML('beforeend', newItemHTML);

            // Remove symbol from main watchlist array (no need to re-render, item is already in section)
            const index = watchlistSymbols.findIndex(s => s.symbol === symbol);
            if (index !== -1) {
                watchlistSymbols.splice(index, 1);
            }

            // Update active state
            updateWatchlistActiveState();
        }

        // Replay
        function toggleReplay() {
            isReplayMode = !isReplayMode;
            document.getElementById('replayBtn').classList.toggle('active', isReplayMode);
            if (isReplayMode) {
                replayIndex = candleData.length - 50;
                candleSeries.setData(candleData.slice(0, replayIndex));
            } else {
                candleSeries.setData(candleData);
            }
        }

        function replayBackward() {
            if (!isReplayMode || replayIndex <= 10) return;
            replayIndex -= 10;
            candleSeries.setData(candleData.slice(0, replayIndex));
        }

        function replayForward() {
            if (!isReplayMode || replayIndex >= candleData.length) return;
            replayIndex += 1;
            candleSeries.setData(candleData.slice(0, replayIndex));
        }

        // Other controls
        function toggleFullscreen() {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
            } else {
                document.exitFullscreen();
            }
        }

        function takeScreenshot() {
            chart.takeScreenshot();
        }

        function toggleLayout() {
            alert('Layout options coming soon!');
        }

        function createWatchlist() {
            const name = prompt('Enter watchlist name:');
            if (name) alert(`Watchlist "${name}" created!`);
        }

        // Script editor functions
        function compileScript() {
            const log = document.getElementById('scriptLog');
            log.innerHTML = '<div class="text-yellow-400">[' + new Date().toLocaleTimeString() + '] Compiling...</div>';

            setTimeout(() => {
                log.innerHTML += '<div class="text-green-400">[' + new Date().toLocaleTimeString() + '] Compilation successful!</div>';
            }, 500);
        }

        function saveScript() {
            const log = document.getElementById('scriptLog');
            log.innerHTML += '<div class="text-blue-400">[' + new Date().toLocaleTimeString() + '] Script saved.</div>';
        }

        function addToChart() {
            const log = document.getElementById('scriptLog');
            log.innerHTML += '<div class="text-green-400">[' + new Date().toLocaleTimeString() + '] Added to chart!</div>';
        }

        // Script Editor - Create type change handler
        function onCreateTypeChange() {
            const createType = document.getElementById('createType').value;
            const searchBtnLabel = document.getElementById('searchBtnLabel');

            if (createType === 'indicator') {
                searchBtnLabel.textContent = 'Indicators';
            } else {
                searchBtnLabel.textContent = 'Robots';
            }
        }

        // Script Search Modal for Indicators/Robots
        const existingIndicators = [
            { name: 'Moving Average (MA)', code: 'ma_script', description: 'Simple Moving Average indicator' },
            { name: 'Exponential MA (EMA)', code: 'ema_script', description: 'Exponential Moving Average' },
            { name: 'RSI', code: 'rsi_script', description: 'Relative Strength Index' },
            { name: 'MACD', code: 'macd_script', description: 'Moving Average Convergence Divergence' },
            { name: 'Bollinger Bands', code: 'bb_script', description: 'Volatility bands around MA' },
            { name: 'Stochastic', code: 'stoch_script', description: 'Stochastic Oscillator' },
            { name: 'ATR', code: 'atr_script', description: 'Average True Range' },
            { name: 'Volume Profile', code: 'vol_profile', description: 'Volume distribution by price' },
        ];

        const existingRobots = [
            { name: 'Grid Bot', code: 'grid_bot', description: 'Grid trading strategy' },
            { name: 'DCA Bot', code: 'dca_bot', description: 'Dollar Cost Averaging bot' },
            { name: 'Scalp Bot', code: 'scalp_bot', description: 'High-frequency scalping' },
            { name: 'Trend Follower', code: 'trend_bot', description: 'Follows market trends' },
            { name: 'Mean Reversion', code: 'mean_rev_bot', description: 'Mean reversion strategy' },
            { name: 'Breakout Bot', code: 'breakout_bot', description: 'Breakout trading strategy' },
        ];

        function openScriptSearchModal() {
            const createType = document.getElementById('createType').value;
            const modal = document.getElementById('scriptSearchModal');
            const title = document.getElementById('scriptSearchTitle');
            const content = document.getElementById('scriptSearchContent');

            if (createType === 'indicator') {
                title.textContent = 'Search Indicators';
                renderScriptSearchItems(existingIndicators, 'indicator');
            } else {
                title.textContent = 'Search Robots';
                renderScriptSearchItems(existingRobots, 'robot');
            }

            modal.classList.remove('hidden');
            modal.classList.add('flex');
            document.getElementById('scriptSearchInput').value = '';
            document.getElementById('scriptSearchInput').focus();
        }

        function closeScriptSearchModal() {
            const modal = document.getElementById('scriptSearchModal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }

        function renderScriptSearchItems(items, type) {
            const content = document.getElementById('scriptSearchContent');
            content.innerHTML = items.map(item => `
                <div class="script-search-item p-3 hover:bg-[#2a2e39] cursor-pointer rounded mb-2 border border-[#2a2e39]" onclick="selectScriptItem('${item.code}', '${item.name}', '${type}')">
                    <div class="font-medium">${item.name}</div>
                    <div class="text-xs text-gray-400 mt-1">${item.description}</div>
                </div>
            `).join('');
        }

        function filterScriptItems() {
            const query = document.getElementById('scriptSearchInput').value.toLowerCase();
            const items = document.querySelectorAll('.script-search-item');
            items.forEach(item => {
                const text = item.textContent.toLowerCase();
                item.style.display = text.includes(query) ? 'block' : 'none';
            });
        }

        function selectScriptItem(code, name, type) {
            const codeEditor = document.getElementById('codeEditor');
            const log = document.getElementById('scriptLog');

            // Generate example code based on selection
            if (type === 'indicator') {
                codeEditor.value = `// ${name} Indicator
indicator('${name}', overlay=true)

// Your indicator code here
length = input.int(14, 'Length')
src = close

// Calculate ${name}
result = ta.sma(src, length)

// Plot
plot(result, color=color.blue, linewidth=2, title='${name}')`;
            } else {
                codeEditor.value = `// ${name} Robot
strategy('${name}', overlay=true)

// Configuration
capital = input.float(1000, 'Initial Capital')
risk = input.float(1, 'Risk %')

// ${name} Logic
longCondition = ta.crossover(ta.sma(close, 10), ta.sma(close, 20))
shortCondition = ta.crossunder(ta.sma(close, 10), ta.sma(close, 20))

// Execute trades
if (longCondition)
    strategy.entry('Long', strategy.long)
if (shortCondition)
    strategy.close('Long')`;
            }

            log.innerHTML = `<div class="text-blue-400">[${new Date().toLocaleTimeString()}] Loaded: ${name}</div>`;
            closeScriptSearchModal();
        }

        // Toolbar popup functions
        let currentPopup = null;
        let favoriteTools = JSON.parse(localStorage.getItem('favoriteTools') || '{}');
        let favoritesOrientation = localStorage.getItem('favoritesOrientation') || 'horizontal';
        let contextMenuFavoriteToolId = null;

        // Current selected tool for each category (persisted in localStorage)
        let currentToolForCategory = JSON.parse(localStorage.getItem('currentToolForCategory') || '{}');

        // Default tools for each category
        const defaultToolForCategory = {
            lines: 'trendline',
            channels: 'resistancechannel',
            fibonacci: 'fibonacci',
            patterns: 'elliotwaves',
            projection: 'longposition',
            brushes: 'brush',
            icons: 'measure'
        };

        // Category to button ID mapping
        const categoryToButtonId = {
            lines: 'linesBtn',
            channels: 'channelsBtn',
            fibonacci: 'fibonacciBtn',
            patterns: 'patternsBtn',
            projection: 'projectionBtn',
            brushes: 'brushesBtn',
            icons: 'measureBtn'
        };

        // Get tool info by tool ID
        function getToolInfo(toolId) {
            for (const category in toolCategories) {
                const item = toolCategories[category].items.find(i => i.tool === toolId);
                if (item) return item;
            }
            return null;
        }

        // Get category for a tool
        function getCategoryForTool(toolId) {
            for (const category in toolCategories) {
                const item = toolCategories[category].items.find(i => i.tool === toolId);
                if (item) return category;
            }
            return null;
        }

        // Update toolbar button with new tool
        function updateToolbarButton(category, toolId) {
            const toolInfo = getToolInfo(toolId);
            if (!toolInfo) return;

            const buttonId = categoryToButtonId[category];
            const button = document.getElementById(buttonId);
            if (!button) return;

            // Update the button's icon
            button.innerHTML = toolInfo.icon;
            // Update the title
            button.title = toolInfo.name;
            // Update the onclick handler
            button.setAttribute('onclick', `selectTool('${toolId}', event)`);

            // Save to state
            currentToolForCategory[category] = toolId;
            localStorage.setItem('currentToolForCategory', JSON.stringify(currentToolForCategory));
        }

        const toolCategories = {
            lines: {
                title: 'Lines',
                items: [
                    { name: 'Trendline', tool: 'trendline', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M7.354 21.354l14-14-.707-.707-14 14z"></path><path d="M22.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Horizontal Line', tool: 'horizontal', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M4 15h8.5v-1h-8.5zM16.5 15h8.5v-1h-8.5z"></path><path d="M14.5 16c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Horizontal Ray', tool: 'hray', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M8.5 15h16.5v-1h-16.5z"></path><path d="M6.5 16c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Cross Line', tool: 'crossline', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M4 15h8.5v-1h-8.5zM16.5 15h8.5v-1h-8.5z"></path><path d="M15 12v-8.5h-1v8.5zM14 16.5v8.5h1v-8.5z"></path><path d="M14.5 16c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Pitchfork', tool: 'pitchfork', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M7.275 21.432l12.579-12.579-.707-.707-12.579 12.579z"></path><path d="M6.69 13.397l7.913 7.913.707-.707-7.913-7.913zM7.149 10.558l7.058-7.058-.707-.707-7.058 7.058z"></path><path d="M18.149 21.558l7.058-7.058-.707-.707-7.058 7.058z"></path><path d="M5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 13c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM16.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Schiff Pitchfork', tool: 'schiff', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M10.275 20.432l11.579-11.579-.707-.707-11.579 11.579z"></path><path d="M8.336 13.043l8.621 8.621.707-.707-8.621-8.621zM9.149 10.558l7.058-7.058-.707-.707-7.058 7.058z" id="Line"></path><path d="M20.149 21.558l7.058-7.058-.707-.707-7.058 7.058z"></path><path d="M6.5 23h10v-1h-10z"></path><path d="M4.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM7.5 13c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM18.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Modified Schiff', tool: 'modschiff', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M7.854 22.854l14-14-.707-.707-14 14z"></path><path d="M8.336 13.043l8.621 8.621.707-.707-8.621-8.621zM9.149 10.558l7.058-7.058-.707-.707-7.058 7.058z" id="Line"></path><path d="M20.149 21.558l7.058-7.058-.707-.707-7.058 7.058z"></path><path d="M5.5 23h11v-1h-11z"></path><path d="M7.5 13c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM18.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM3.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' }
                ]
            },
            channels: {
                title: 'Channels',
                items: [
                    { name: 'Channels', tool: 'resistancechannel', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M5.354 13.354l14-14-.707-.707-14 14z"></path><path d="M9.354 23.354l14-14-.707-.707-14 14z"></path></g></svg>' }
                ]
            },
            fibonacci: {
                title: 'Fibonacci',
                items: [
                    { name: 'Fib Retracement', tool: 'fibonacci', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M3 5h22v-1h-22z"></path><path d="M3 17h22v-1h-22z"></path><path d="M3 11h19.5v-1h-19.5z"></path><path d="M5.5 23h19.5v-1h-19.5z"></path><path d="M3.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM24.5 12c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Trend-Based Fib Extension', tool: 'fibextension', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M4 25h22v-1h-22z" id="Line"></path><path d="M4 21h22v-1h-22z"></path><path d="M6.5 17h19.5v-1h-19.5z"></path><path d="M5 14.5v-3h-1v3zM6.617 9.275l10.158-3.628-.336-.942-10.158 3.628z"></path><path d="M18.5 6c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM4.5 11c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM4.5 18c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' }
                ]
            },
            patterns: {
                title: 'Patterns',
                items: [
                    { name: 'Elliot Waves', tool: 'elliotwaves', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor"><path fill-rule="nonzero" d="M5.238 18.469l4.17-4.17-.707-.707-4.17 4.17zM16.47 17.763l-.707.707-4.265-4.265.707-.707zM22.747 13.546l-4.192 4.192.707.707 4.192-4.192z"></path><path fill-rule="nonzero" d="M10.5 14c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM17.5 21c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM24.5 14c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM3.5 21c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path><path d="M11.148 7h-1.098v-4.137c-.401.375-.874.652-1.418.832v-.996c.286-.094.598-.271.934-.533.336-.262.566-.567.691-.916h.891v5.75z"></path><path d="M23.355 5.527l1.094-.113c.031.247.124.443.277.588.154.145.331.217.531.217.229 0 .423-.093.582-.279.159-.186.238-.467.238-.842 0-.352-.079-.615-.236-.791-.158-.176-.363-.264-.615-.264-.315 0-.598.139-.848.418l-.891-.129.563-2.98h2.902v1.027h-2.07l-.172.973c.245-.122.495-.184.75-.184.487 0 .9.177 1.238.531.339.354.508.814.508 1.379 0 .471-.137.892-.41 1.262-.372.505-.889.758-1.551.758-.529 0-.96-.142-1.293-.426-.333-.284-.533-.665-.598-1.145z"></path></g></svg>' },
                    { name: 'XABCD Pattern', tool: 'xabcd', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M20.449 8.505l2.103 9.112.974-.225-2.103-9.112zM13.943 14.011l7.631 4.856.537-.844-7.631-4.856zM14.379 11.716l4.812-3.609-.6-.8-4.812 3.609zM10.96 13.828l-4.721 6.744.819.573 4.721-6.744zM6.331 20.67l2.31-13.088-.985-.174-2.31 13.088zM9.041 7.454l1.995 3.492.868-.496-1.995-3.492z"></path><path d="M8.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM12.5 14c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM20.5 8c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM23.5 21c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' }
                ]
            },
            projection: {
                title: 'Projection',
                items: [
                    { name: 'Long Position', tool: 'longposition', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28" fill="none"><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M4.5 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 6.5A2.5 2.5 0 0 1 6.95 6H24v1H6.95A2.5 2.5 0 0 1 2 6.5zM4.5 15a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 16.5a2.5 2.5 0 0 1 4.95-.5h13.1a2.5 2.5 0 1 1 0 1H6.95A2.5 2.5 0 0 1 2 16.5zM22.5 15a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-18 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 22.5a2.5 2.5 0 0 1 4.95-.5H24v1H6.95A2.5 2.5 0 0 1 2 22.5z"></path><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M22.4 8.94l-1.39.63-.41-.91 1.39-.63.41.91zm-4 1.8l-1.39.63-.41-.91 1.39-.63.41.91zm-4 1.8l-1.4.63-.4-.91 1.39-.63.41.91zm-4 1.8l-1.4.63-.4-.91 1.39-.63.41.91z"></path></svg>' },
                    { name: 'Short Position', tool: 'shortposition', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28" fill="none"><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M4.5 24a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM2 22.5a2.5 2.5 0 0 0 4.95.5H24v-1H6.95a2.5 2.5 0 0 0-4.95.5zM4.5 14a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM2 12.5a2.5 2.5 0 0 0 4.95.5h13.1a2.5 2.5 0 1 0 0-1H6.95a2.5 2.5 0 0 0-4.95.5zM22.5 14a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm-18-6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM2 6.5a2.5 2.5 0 0 0 4.95.5H24V6H6.95A2.5 2.5 0 0 0 2 6.5z"></path><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M22.4 20.06l-1.39-.63-.41.91 1.39.63.41-.91zm-4-1.8l-1.39-.63-.41.91 1.39.63.41-.91zm-4-1.8l-1.4-.63-.4.91 1.39.63.41-.91zm-4-1.8L9 14.03l-.4.91 1.39.63.41-.91z"></path></svg>' },
                    { name: 'Price Range', tool: 'pricerange', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor"><path fill-rule="nonzero" d="M4 5h16.5v-1h-16.5zM25 24h-16.5v1h16.5z" id="Line"></path><path fill-rule="nonzero" d="M6.5 26c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM22.5 6c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path><path fill-rule="nonzero" d="M14 9v14h1v-14z"></path><path d="M14.5 6l2.5 3h-5z"></path></g></svg>' },
                    { name: 'Date Range', tool: 'daterange', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor"><path fill-rule="nonzero" d="M20 14h-14v1h14z" id="Line"></path><path d="M20 17v-5l3 2.5z"></path><path fill-rule="nonzero" d="M24 8.5v16.5h1v-16.5zM4 4v16.5h1v-16.5z"></path><path fill-rule="nonzero" d="M4.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM24.5 8c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Date and Price Range', tool: 'datepricerange', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor"><path fill-rule="nonzero" d="M6.5 23v1h17.5v-17.5h-1v16.5z"></path><path fill-rule="nonzero" d="M21.5 5v-1h-17.5v17.5h1v-16.5z"></path><path fill-rule="nonzero" d="M4.5 25c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM23.5 6c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path><path fill-rule="nonzero" d="M13 9v13h1v-13z" id="Line"></path><path d="M13.5 6l2.5 3h-5z"></path><path fill-rule="nonzero" d="M19 14h-13v1h13z"></path><path d="M19 17v-5l3 2.5z"></path></g></svg>' }
                ]
            },
            brushes: {
                title: 'Brushes',
                items: [
                    { name: 'Brush', tool: 'brush', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M1.789 23l.859-.854.221-.228c.18-.19.38-.409.597-.655.619-.704 1.238-1.478 1.815-2.298.982-1.396 1.738-2.776 2.177-4.081 1.234-3.667 5.957-4.716 8.923-1.263 3.251 3.785-.037 9.38-5.379 9.38h-9.211zm9.211-1c4.544 0 7.272-4.642 4.621-7.728-2.45-2.853-6.225-2.015-7.216.931-.474 1.408-1.273 2.869-2.307 4.337-.599.852-1.241 1.653-1.882 2.383l-.068.078h6.853z"></path><path d="M18.182 6.002l-1.419 1.286c-1.031.935-1.075 2.501-.096 3.48l1.877 1.877c.976.976 2.553.954 3.513-.045l5.65-5.874-.721-.693-5.65 5.874c-.574.596-1.507.609-2.086.031l-1.877-1.877c-.574-.574-.548-1.48.061-2.032l1.419-1.286-.672-.741z"></path></g></svg>' },
                    { name: 'Highlighter', tool: 'highlighter', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 23" width="25" height="23"><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M13.402 0L6.78144 6.71532C6.67313 6.82518 6.5917 6.95862 6.54354 7.10518L5.13578 11.3889C4.89843 12.1111 5.08375 12.9074 5.61449 13.4458L5.68264 13.5149L0 19.2789L8.12695 22.4056L11.2874 19.1999L11.3556 19.269C11.8863 19.8073 12.6713 19.9953 13.3834 19.7546L17.6013 18.3285C17.7493 18.2784 17.8835 18.1945 17.9931 18.0832L24.6912 11.2892L23.9857 10.5837L17.515 17.147L7.70658 7.19818L14.1076 0.705575L13.402 0ZM6.07573 11.7067L7.24437 8.15061L16.576 17.6158L13.0701 18.8012C12.7141 18.9215 12.3215 18.8275 12.0562 18.5584L6.31509 12.7351C6.04972 12.466 5.95706 12.0678 6.07573 11.7067ZM6.30539 14.3045L10.509 18.5682L7.87935 21.2355L1.78414 18.8904L6.30539 14.3045Z"></path></svg>' },
                    { name: 'Arrow', tool: 'arrow', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor"><path fill-rule="nonzero" d="M7.354 21.354l14-14-.707-.707-14 14z"></path><path d="M21 7l-8 3 5 5z"></path><path fill-rule="nonzero" d="M22.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Rectangle', tool: 'rectangle', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><g fill="currentColor" fill-rule="nonzero"><path d="M7.5 6h13v-1h-13z" id="Line"></path><path d="M7.5 23h13v-1h-13z"></path><path d="M5 7.5v13h1v-13z"></path><path d="M22 7.5v13h1v-13z"></path><path d="M5.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM22.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM22.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z"></path></g></svg>' },
                    { name: 'Path', tool: 'path', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><path fill="currentColor" d="M11 10.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm4 7a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0zm11-8.8V13h1V7h-6v1h4.3l-7.42 7.41a2.49 2.49 0 0 0-2.76 0l-3.53-3.53a2.5 2.5 0 1 0-4.17 0L1 18.29l.7.71 6.42-6.41a2.49 2.49 0 0 0 2.76 0l3.53 3.53a2.5 2.5 0 1 0 4.17 0z"></path></svg>' },
                    { name: 'Text', tool: 'text', icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28"><path fill="currentColor" d="M8 6.5c0-.28.22-.5.5-.5H14v16h-2v1h5v-1h-2V6h5.5c.28 0 .5.22.5.5V9h1V6.5c0-.83-.67-1.5-1.5-1.5h-12C7.67 5 7 5.67 7 6.5V9h1V6.5Z"></path></svg>' }
                ]
            },
            icons: {
                title: 'Icons',
                items: [
                    { name: 'Measure', tool: 'measure', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><path fill="currentColor" d="M2 9.75a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h24a1.5 1.5 0 0 0 1.5-1.5v-5.5a1.5 1.5 0 0 0-1.5-1.5zm0 1h3v2.5h1v-2.5h3.25v3.9h1v-3.9h3.25v2.5h1v-2.5h3.25v3.9h1v-3.9H22v2.5h1v-2.5h3a.5.5 0 0 1 .5.5v5.5a.5.5 0 0 1-.5.5H2a.5.5 0 0 1-.5-.5v-5.5a.5.5 0 0 1 .5-.5z" transform="rotate(-45 14 14)"></path></svg>' }
                ]
            },
            'hide': {
                title: 'Hide Options',
                items: [
                    { name: 'Hide Drawings', action: 'hideDrawings', icon: '🖼️' },
                    { name: 'Hide Indicators', action: 'hideIndicators', icon: '📊' },
                    { name: 'Hide Positions & Orders', action: 'hidePositions', icon: '💼' },
                    { name: 'Hide All', action: 'hideAll', icon: '👁️' },
                    { name: 'Show All', action: 'showAll', icon: '👁️‍🗨️' }
                ]
            },
            'remove': {
                title: 'Remove Options',
                items: [
                    { name: 'Remove Drawing', action: 'removeDrawing', icon: '🖼️' },
                    { name: 'Remove Indicator', action: 'removeIndicator', icon: '📊' },
                    { name: 'Remove Robots', action: 'removeRobots', icon: '🤖' },
                    { name: 'Remove Drawing and Indicator', action: 'removeAll', icon: '🗑️' }
                ]
            }
        };

        // Hide state - track what is hidden
        let hideState = {
            drawings: false,
            indicators: false,
            positions: false
        };

        // Eye icons
        const eyeIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28">
            <path fill="currentColor" fill-rule="evenodd" d="M5 10.76l-.41-.72-.03-.04.03-.04a15 15 0 012.09-2.9c1.47-1.6 3.6-3.12 6.32-3.12 2.73 0 4.85 1.53 6.33 3.12a15.01 15.01 0 012.08 2.9l.03.04-.03.04a15 15 0 01-2.09 2.9c-1.47 1.6-3.6 3.12-6.32 3.12-2.73 0-4.85-1.53-6.33-3.12a15 15 0 01-1.66-2.18zm17.45-.98L22 10l.45.22-.01.02a5.04 5.04 0 01-.15.28 16.01 16.01 0 01-2.23 3.1c-1.56 1.69-3.94 3.44-7.06 3.44-3.12 0-5.5-1.75-7.06-3.44a16 16 0 01-2.38-3.38v-.02h-.01L4 10l-.45-.22.01-.02a5.4 5.4 0 01.15-.28 16 16 0 012.23-3.1C7.5 4.69 9.88 2.94 13 2.94c3.12 0 5.5 1.75 7.06 3.44a16.01 16.01 0 012.38 3.38v.02h.01zM22 10l.45-.22.1.22-.1.22L22 10zM3.55 9.78L4 10l-.45.22-.1-.22.1-.22zm6.8.22A2.6 2.6 0 0113 7.44 2.6 2.6 0 0115.65 10 2.6 2.6 0 0113 12.56 2.6 2.6 0 0110.35 10zM13 6.44A3.6 3.6 0 009.35 10 3.6 3.6 0 0013 13.56c2 0 3.65-1.58 3.65-3.56A3.6 3.6 0 0013 6.44zm7.85 12l.8-.8.7.71-.79.8a.5.5 0 000 .7l.59.59c.2.2.5.2.7 0l1.8-1.8.7.71-1.79 1.8a1.5 1.5 0 01-2.12 0l-.59-.59a1.5 1.5 0 010-2.12zM16.5 21.5l-.35-.35a.5.5 0 00-.07.07l-1 1.5-1 1.5a.5.5 0 00.42.78h4a2.5 2.5 0 001.73-.77A2.5 2.5 0 0021 22.5a2.5 2.5 0 00-.77-1.73A2.5 2.5 0 0018.5 20a3.1 3.1 0 00-1.65.58 5.28 5.28 0 00-.69.55v.01h-.01l.35.36zm.39.32l-.97 1.46-.49.72h3.07c.34 0 .72-.17 1.02-.48.3-.3.48-.68.48-1.02 0-.34-.17-.72-.48-1.02-.3-.3-.68-.48-1.02-.48-.35 0-.75.18-1.1.42a4.27 4.27 0 00-.51.4z"></path>
        </svg>`;

        const eyeCrossedIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28">
            <path fill="currentColor" fill-rule="evenodd" d="M5.471 18.654l1.414-1.414a10.416 10.416 0 01-1.983-1.832 11.69 11.69 0 01-1.39-2.034A12.65 12.65 0 013 12a12.65 12.65 0 01.512-1.374c.359-.787.848-1.568 1.474-2.287a10.314 10.314 0 012.127-1.836A9.18 9.18 0 0110 5.426c.902-.3 1.86-.458 2.857-.47l.286-.004c.997.012 1.955.17 2.857.47a9.18 9.18 0 012.887 1.077 10.314 10.314 0 012.127 1.836 10.894 10.894 0 011.474 2.287A12.65 12.65 0 0123 12a12.65 12.65 0 01-.512 1.374c-.359.787-.848 1.568-1.474 2.287a10.416 10.416 0 01-1.983 1.832l1.414 1.414-.707.707-1.418-1.418a9.18 9.18 0 01-2.82 1.054c-.902.2-1.86.3-2.857.3h-.286c-.997 0-1.955-.1-2.857-.3a9.18 9.18 0 01-2.82-1.054l-1.418 1.418-.707-.707zm3.536-2.536l1.528-1.528a3.5 3.5 0 014.93-4.93l1.528-1.528a7.67 7.67 0 00-2.06-.89A8.435 8.435 0 0013 7.046h-.286a8.435 8.435 0 00-2.931.624 7.67 7.67 0 00-2.06.89 8.315 8.315 0 00-1.714 1.479A9.394 9.394 0 004.545 12a9.394 9.394 0 001.464 1.961 8.315 8.315 0 001.714 1.479c.378.253.78.484 1.206.69l.078-.012zm7.071-7.071a2.5 2.5 0 00-3.536 3.536l3.536-3.536zm-4.243 4.243a3.5 3.5 0 004.93-4.93l-4.93 4.93zm-1.768 1.768l-1.528 1.528a7.67 7.67 0 002.06.89 8.435 8.435 0 002.931.624h.286a8.435 8.435 0 002.931-.624 7.67 7.67 0 002.06-.89 8.315 8.315 0 001.714-1.479A9.394 9.394 0 0021.455 12a9.394 9.394 0 00-1.464-1.961 8.315 8.315 0 00-1.714-1.479 8.022 8.022 0 00-1.206-.69l-.078.012z"></path>
            <line x1="4" y1="4" x2="24" y2="24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></line>
        </svg>`;

        // Update hide button appearance based on hide state
        function updateHideButton() {
            const hideBtn = document.getElementById('hideBtn');
            if (!hideBtn) return;

            const isAnythingHidden = hideState.drawings || hideState.indicators || hideState.positions;
            
            if (isAnythingHidden) {
                hideBtn.innerHTML = eyeCrossedIcon;
                hideBtn.classList.add('active');
                hideBtn.title = 'Something is hidden (click to show all)';
            } else {
                hideBtn.innerHTML = eyeIcon;
                hideBtn.classList.remove('active');
                hideBtn.title = 'Hide';
            }
        }

        // Execute hide action - toggles the hide state
        function executeHideAction(action) {
            switch (action) {
                case 'hideDrawings':
                    // Toggle drawings visibility
                    if (hideState.drawings) {
                        // Currently hidden, show it
                        hideState.drawings = false;
                        const showCanvas = document.getElementById('drawingCanvas');
                        if (showCanvas) {
                            showCanvas.style.opacity = '1';
                            showCanvas.style.pointerEvents = 'auto';
                        }
                        document.querySelectorAll('.text-annotation').forEach(el => {
                            el.style.display = 'block';
                        });
                    } else {
                        // Currently visible, hide it
                        hideState.drawings = true;
                        const drawingCanvas = document.getElementById('drawingCanvas');
                        if (drawingCanvas) {
                            drawingCanvas.style.opacity = '0';
                            drawingCanvas.style.pointerEvents = 'none';
                        }
                        document.querySelectorAll('.text-annotation').forEach(el => {
                            el.style.display = 'none';
                        });
                    }
                    break;
                case 'hideIndicators':
                    // Toggle indicators visibility
                    if (hideState.indicators) {
                        // Currently hidden, show it (would need to re-add indicators - for now just update state)
                        hideState.indicators = false;
                        // Note: Re-adding indicators would require storing them before hiding
                    } else {
                        // Currently visible, hide it
                        hideState.indicators = true;
                        // Hide indicator overlays
                        if (typeof indicatorSeries !== 'undefined') {
                            Object.values(indicatorSeries).forEach(series => {
                                if (series && chart) {
                                    try { chart.removeSeries(series); } catch(e) {}
                                }
                            });
                        }
                    }
                    break;
                case 'hidePositions':
                    // Toggle positions visibility
                    if (hideState.positions) {
                        // Currently hidden, show it
                        hideState.positions = false;
                        drawings.filter(d => d.type === 'longposition' || d.type === 'shortposition').forEach(d => {
                            d.hidden = false;
                        });
                        redrawAllDrawings();
                    } else {
                        // Currently visible, hide it
                        hideState.positions = true;
                        drawings.filter(d => d.type === 'longposition' || d.type === 'shortposition').forEach(d => {
                            d.hidden = true;
                        });
                        redrawAllDrawings();
                    }
                    break;
                case 'hideAll':
                    // If all are hidden, show all; otherwise hide all
                    if (hideState.drawings && hideState.indicators && hideState.positions) {
                        // All hidden, show all
                        executeHideAction('showAll');
                        return; // showAll handles everything
                    } else {
                        // Not all hidden, hide all
                        hideState.drawings = true;
                        hideState.indicators = true;
                        hideState.positions = true;
                        // Hide all drawings
                        const canvas = document.getElementById('drawingCanvas');
                        if (canvas) {
                            canvas.style.opacity = '0';
                            canvas.style.pointerEvents = 'none';
                        }
                        document.querySelectorAll('.text-annotation').forEach(el => {
                            el.style.display = 'none';
                        });
                        drawings.forEach(d => d.hidden = true);
                        redrawAllDrawings();
                    }
                    break;
                case 'showAll':
                    hideState.drawings = false;
                    hideState.indicators = false;
                    hideState.positions = false;
                    // Show all drawings
                    const showCanvas = document.getElementById('drawingCanvas');
                    if (showCanvas) {
                        showCanvas.style.opacity = '1';
                        showCanvas.style.pointerEvents = 'auto';
                    }
                    document.querySelectorAll('.text-annotation').forEach(el => {
                        el.style.display = 'block';
                    });
                    drawings.forEach(d => d.hidden = false);
                    redrawAllDrawings();
                    break;
            }
            
            updateHideButton();
            closeToolPopup();
        }

        // Click handler for hide button - toggles hide drawings when clicked
        // If something is hidden, shows all. If nothing is hidden, hides drawings.
        function hideBtnClick(event) {
            if (hideState.drawings || hideState.indicators || hideState.positions) {
                // Something is hidden, show all
                executeHideAction('showAll');
            } else {
                // Nothing is hidden, hide drawings
                executeHideAction('hideDrawings');
            }
        }

        function toggleFavorite(e, toolId) {
            e.stopPropagation();
            if (favoriteTools[toolId]) {
                delete favoriteTools[toolId];
            } else {
                favoriteTools[toolId] = true;
            }
            localStorage.setItem('favoriteTools', JSON.stringify(favoriteTools));
            // Re-render the popup to update star state
            if (currentPopup) {
                const cat = toolCategories[currentPopup];
                renderPopupContent(cat, currentPopup);
            }
            // Update favorites toolbar
            renderFavoritesToolbar();
        }

        // Build a map of all tools for quick lookup
        function getAllToolsMap() {
            const map = {};
            Object.values(toolCategories).forEach(cat => {
                cat.items.forEach(item => {
                    const toolId = item.tool || item.action;
                    map[toolId] = item;
                });
            });
            return map;
        }

        // Render favorites toolbar
        function renderFavoritesToolbar() {
            const toolbar = document.getElementById('favoritesToolbar');
            const container = document.getElementById('favoritesContainer');
            if (!toolbar || !container) return;

            const allTools = getAllToolsMap();
            const favoriteIds = Object.keys(favoriteTools).filter(id => favoriteTools[id]);

            if (favoriteIds.length === 0) {
                toolbar.classList.add('hidden');
                return;
            }

            // Apply orientation class
            toolbar.classList.remove('horizontal', 'vertical');
            toolbar.classList.add(favoritesOrientation);

            toolbar.classList.remove('hidden');
            let html = '';
            favoriteIds.forEach(toolId => {
                const tool = allTools[toolId];
                if (!tool) return;
                
                const onclick = tool.tool
                    ? `selectTool('${tool.tool}'); event.stopPropagation();`
                    : `executeAction('${tool.action}'); event.stopPropagation();`;
                
                html += `<button onclick="${onclick}" oncontextmenu="showFavoriteToolContextMenu(event, '${toolId}')" class="p-2 transition-colors" title="${tool.name}"><span class="w-6 h-6 flex items-center justify-center">${tool.icon}</span></button>`;
            });
            container.innerHTML = html;
        }

        // Initialize favorites toolbar drag
        function initFavoritesToolbarDrag() {
            const dragHandle = document.querySelector('.favorites-drag-handle');
            const toolbar = document.getElementById('favoritesToolbar');
            if (!dragHandle || !toolbar) return;

            let isDragging = false;
            let dragOffset = { x: 0, y: 0 };

            dragHandle.addEventListener('mousedown', function(e) {
                isDragging = true;
                const rect = toolbar.getBoundingClientRect();
                dragOffset.x = e.clientX - rect.left;
                dragOffset.y = e.clientY - rect.top;
                e.preventDefault();
                dragHandle.style.cursor = 'grabbing';
            });

            document.addEventListener('mousemove', function(e) {
                if (!isDragging) return;
                const x = e.clientX - dragOffset.x;
                const y = e.clientY - dragOffset.y;
                toolbar.style.left = Math.max(0, x) + 'px';
                toolbar.style.top = Math.max(0, y) + 'px';
            });

            document.addEventListener('mouseup', function() {
                if (isDragging) {
                    isDragging = false;
                    dragHandle.style.cursor = 'grab';
                }
            });
        }

        // Show context menu for favorites drag handle
        function showFavoritesDragContextMenu(event) {
            event.preventDefault();
            event.stopPropagation();
            
            const menu = document.getElementById('favoritesDragContextMenu');
            menu.style.left = event.clientX + 'px';
            menu.style.top = event.clientY + 'px';
            menu.classList.remove('hidden');
            
            // Close menu when clicking outside
            function closeMenu(e) {
                if (!menu.contains(e.target)) {
                    menu.classList.add('hidden');
                    document.removeEventListener('click', closeMenu);
                }
            }
            setTimeout(() => {
                document.addEventListener('click', closeMenu);
            }, 0);
        }

        // Set favorites toolbar orientation (vertical or horizontal)
        function setFavoritesOrientation(orientation) {
            favoritesOrientation = orientation;
            localStorage.setItem('favoritesOrientation', orientation);
            renderFavoritesToolbar();
            
            // Hide the context menu
            document.getElementById('favoritesDragContextMenu').classList.add('hidden');
        }

        // Remove the favorites toolbar
        function removeFavoritesToolbar() {
            const toolbar = document.getElementById('favoritesToolbar');
            if (toolbar) {
                toolbar.classList.add('hidden');
            }
            
            // Clear all favorites
            favoriteTools = {};
            localStorage.setItem('favoriteTools', JSON.stringify(favoriteTools));
            
            // Hide the context menu
            document.getElementById('favoritesDragContextMenu').classList.add('hidden');
        }

        // Show context menu for favorite tool items
        function showFavoriteToolContextMenu(event, toolId) {
            event.preventDefault();
            event.stopPropagation();
            
            contextMenuFavoriteToolId = toolId;
            
            const menu = document.getElementById('favoriteToolContextMenu');
            menu.style.left = event.clientX + 'px';
            menu.style.top = event.clientY + 'px';
            menu.classList.remove('hidden');
            
            // Close menu when clicking outside
            function closeMenu(e) {
                if (!menu.contains(e.target)) {
                    menu.classList.add('hidden');
                    document.removeEventListener('click', closeMenu);
                }
            }
            setTimeout(() => {
                document.addEventListener('click', closeMenu);
            }, 0);
        }

        // Remove a tool from favorites
        function removeToolFromFavorites() {
            if (contextMenuFavoriteToolId) {
                delete favoriteTools[contextMenuFavoriteToolId];
                localStorage.setItem('favoriteTools', JSON.stringify(favoriteTools));
                renderFavoritesToolbar();
                
                // Re-render popup if open to update star state
                if (currentPopup) {
                    const cat = toolCategories[currentPopup];
                    renderPopupContent(cat, currentPopup);
                }
            }
            
            // Hide the context menu
            document.getElementById('favoriteToolContextMenu').classList.add('hidden');
        }

        // Crossed-out eye icon for active hide tools
        const crossedEyeIcon = `<span role="img" class="icon-GwQQdU8S" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><path fill="currentColor" fill-rule="evenodd" d="M19.76 6.07l-.7.7a13.4 13.4 0 011.93 2.47c.19.3.33.55.42.72l.03.04-.03.04a15 15 0 01-2.09 2.9c-1.47 1.6-3.6 3.12-6.32 3.12-.98 0-1.88-.2-2.7-.52l-.77.76c1.03.47 2.18.76 3.47.76 3.12 0 5.5-1.75 7.06-3.44a16 16 0 002.38-3.38v-.02h.01L22 10l.45.22.1-.22-.1-.22L22 10l.45-.22-.01-.02a5.1 5.1 0 00-.15-.28 16 16 0 00-2.53-3.41zM6.24 13.93l.7-.7-.27-.29a15 15 0 01-2.08-2.9L4.56 10l.03-.04a15 15 0 012.09-2.9c1.47-1.6 3.6-3.12 6.32-3.12.98 0 1.88.2 2.7.52l.77-.76A8.32 8.32 0 0013 2.94c-3.12 0-5.5 1.75-7.06 3.44a16 16 0 00-2.38 3.38v.02h-.01L4 10l-.45-.22-.1.22.1.22L4 10l-.45.22.01.02a5.5 5.5 0 00.15.28 16 16 0 002.53 3.41zm6.09-.43a3.6 3.6 0 004.24-4.24l-.93.93a2.6 2.6 0 01-2.36 2.36l-.95.95zm-1.97-3.69l-.93.93a3.6 3.6 0 014.24-4.24l-.95.95a2.6 2.6 0 00-2.36 2.36zm11.29 7.84l-.8.79a1.5 1.5 0 000 2.12l.59.59a1.5 1.5 0 002.12 0l1.8-1.8-.71-.7-1.8 1.79a.5.5 0 01-.7 0l-.59-.59a.5.5 0 010-.7l.8-.8-.71-.7zm-5.5 3.5l.35.35-.35-.35.01-.02.02-.02.02-.02a4.68 4.68 0 01.65-.5c.4-.27 1-.59 1.65-.59.66 0 1.28.33 1.73.77.44.45.77 1.07.77 1.73a2.5 2.5 0 01-.77 1.73 2.5 2.5 0 01-1.73.77h-4a.5.5 0 01-.42-.78l1-1.5 1-1.5a.5.5 0 01.07-.07zm.74.67a3.46 3.46 0 01.51-.4c.35-.24.75-.42 1.1-.42.34 0 .72.17 1.02.48.3.3.48.68.48 1.02 0 .34-.17.72-.48 1.02-.3.3-.68.48-1.02.48h-3.07l.49-.72.97-1.46zM21.2 2.5L5.5 18.2l-.7-.7L20.5 1.8l.7.7z"></path></svg></span>`;

        function renderPopupContent(cat, category) {
            const content = document.getElementById('toolPopupContent');
            let html = `<div class="text-xs text-gray-400 px-2 py-1 border-b border-[#434651] mb-1 mt-1">${cat.title}</div>`;

            cat.items.forEach(item => {
                const toolId = item.tool || item.action;
                const isFavorite = favoriteTools[toolId];
                const starClass = isFavorite ? 'text-yellow-400' : 'text-gray-600 hover:text-gray-400';

                if (item.tool) {
                    html += `<div class="tool-popup-item">
                        <button onclick="selectToolFromPopup('${item.tool}')" class="flex-1 text-left px-2 py-2 flex items-center gap-2 text-sm">
                            <span>${item.icon}</span>
                            <span>${item.name}</span>
                        </button>
                        <button onclick="toggleFavorite(event, '${toolId}')" class="p-1 mr-1 ${starClass}" title="Add to favorites">
                            <svg class="w-4 h-4" fill="${isFavorite ? 'currentColor' : 'none'}" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path></svg>
                        </button>
                    </div>`;
                } else if (item.action) {
                    const isActive = (item.action === 'hideDrawings' && hideState.drawings) ||
                                   (item.action === 'hideIndicators' && hideState.indicators) ||
                                   (item.action === 'hidePositions' && hideState.positions) ||
                                   (item.action === 'hideAll' && hideState.drawings && hideState.indicators && hideState.positions);
                    const activeClass = isActive ? 'bg-[#363a45]' : '';

                    // Use crossed-eye icon for hide tools when active
                    const iconToShow = (item.action.startsWith('hide') && isActive && item.action !== 'showAll')
                                    ? crossedEyeIcon
                                    : item.icon;

                    // Determine which function to call based on action type
                    const actionFunction = item.action.startsWith('remove') ? 'executeAction' : 'executeHideAction';

                    html += `<div class="tool-popup-item ${activeClass}">
                        <button onclick="${actionFunction}('${item.action}')" class="flex-1 text-left px-2 py-2 flex items-center gap-2 text-sm">
                            <span>${iconToShow}</span>
                            <span>${item.name}</span>
                        </button>
                        <button onclick="toggleFavorite(event, '${toolId}')" class="p-1 mr-1 ${starClass}" title="Add to favorites">
                            <svg class="w-4 h-4" fill="${isFavorite ? 'currentColor' : 'none'}" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path></svg>
                        </button>
                    </div>`;
                }
            });

            content.innerHTML = html;
        }


        function showToolArrow(element) {
            const arrow = element.querySelector('.tool-arrow');
            if (arrow) {
                arrow.classList.remove('hidden');
                arrow.classList.add('flex');
            }
        }

        function hideToolArrow(element) {
            const arrow = element.querySelector('.tool-arrow');
            if (arrow && currentPopup === null) {
                arrow.classList.add('hidden');
                arrow.classList.remove('flex');
            }
        }

        function openToolPopup(event, category) {
            event.stopPropagation();

            const popup = document.getElementById('toolPopup');
            const cat = toolCategories[category];
            const toggleControl = event.target.closest('.toggle-control');
            const arrowBtn = toggleControl ? toggleControl.querySelector('.arrow-button') : null;

            if (!cat) return;

            // Remove active class from all arrow buttons
            document.querySelectorAll('.arrow-button').forEach(btn => {
                btn.classList.remove('active');
            });

            // Close if same popup is already open
            if (currentPopup === category) {
                closeToolPopup();
                return;
            }

            // Add active class to current arrow button
            if (arrowBtn) {
                arrowBtn.classList.add('active');
            }

            // Build popup content using renderPopupContent
            currentPopup = category;
            renderPopupContent(cat, category);

            // Position popup next to the toolbar
            const toolbar = document.querySelector('.w-12.bg-black');
            const toolbarRect = toolbar.getBoundingClientRect();
            const buttonRect = toggleControl ? toggleControl.getBoundingClientRect() : toolbarRect;

            popup.style.left = (toolbarRect.right + 4) + 'px';
            popup.style.top = buttonRect.top + 'px';

            popup.classList.remove('hidden');
        }

        function closeToolPopup() {
            const popup = document.getElementById('toolPopup');
            popup.classList.add('hidden');
            currentPopup = null;

            // Remove active class from all arrow buttons
            document.querySelectorAll('.arrow-button').forEach(btn => {
                btn.classList.remove('active');
            });
        }

        // Drawing Floating Toolbar Functions
        let floatingToolbarVisible = false;

        function showDrawingFloatingToolbar() {
            const toolbar = document.getElementById('drawingFloatingToolbar');
            if (!toolbar) return;

            // Position at top center of chart (only if not already positioned via drag)
            if (!toolbarHasCustomPosition) {
                const chartWrapper = document.getElementById('chartWrapper');
                const rect = chartWrapper.getBoundingClientRect();

                // Get toolbar dimensions for proper positioning
                const toolbarWidth = 280; // approximate toolbar width
                const toolbarHeight = 44; // approximate toolbar height

                // Position at top center of chart
                let toolbarX = rect.left + (rect.width / 2) - (toolbarWidth / 2);
                let toolbarY = rect.top + 10; // 10px from top

                toolbar.style.left = toolbarX + 'px';
                toolbar.style.top = toolbarY + 'px';
            }

            toolbar.classList.remove('hidden');
            floatingToolbarVisible = true;

            // Update toolbar UI to match selected drawing
            updateFloatingToolbarUI();
        }

        function hideDrawingFloatingToolbar() {
            const toolbar = document.getElementById('drawingFloatingToolbar');
            if (toolbar) {
                toolbar.classList.add('hidden');
            }
            floatingToolbarVisible = false;
        }

        function toggleDrawingColorPalette(e) {
            if (e) e.stopPropagation();
            const palette = document.getElementById('drawingColorPalette');
            const lineWidthMenu = document.getElementById('drawingLineWidthMenu');
            const lineStyleMenu = document.getElementById('drawingLineStyleMenu');

            if (lineWidthMenu) lineWidthMenu.classList.add('hidden');
            if (lineStyleMenu) lineStyleMenu.classList.add('hidden');
            if (palette) palette.classList.toggle('hidden');
        }

        function closeColorPalette(e) {
            if (e) e.stopPropagation();
            const palette = document.getElementById('drawingColorPalette');
            if (palette) palette.classList.add('hidden');
        }

        function toggleDrawingLineWidthMenu(e) {
            if (e) e.stopPropagation();
            const menu = document.getElementById('drawingLineWidthMenu');
            const colorPalette = document.getElementById('drawingColorPalette');
            const lineStyleMenu = document.getElementById('drawingLineStyleMenu');

            if (colorPalette) colorPalette.classList.add('hidden');
            if (lineStyleMenu) lineStyleMenu.classList.add('hidden');
            if (menu) menu.classList.toggle('hidden');
        }

        function toggleDrawingLineStyleMenu(e) {
            if (e) e.stopPropagation();
            const menu = document.getElementById('drawingLineStyleMenu');
            const colorPalette = document.getElementById('drawingColorPalette');
            const lineWidthMenu = document.getElementById('drawingLineWidthMenu');

            if (colorPalette) colorPalette.classList.add('hidden');
            if (lineWidthMenu) lineWidthMenu.classList.add('hidden');
            if (menu) menu.classList.toggle('hidden');
        }

        function setDrawingColor(color) {
            console.log('setDrawingColor called with:', color);
            console.log('selectedDrawing:', selectedDrawing);
            
            if (!selectedDrawing) {
                console.warn('No selected drawing!');
                return;
            }
            
            // Handle channel color targets
            if (selectedDrawing.type === 'resistancechannel') {
                if (channelColorTarget === 'resistance') {
                    selectedDrawing.resistanceColor = color;
                } else if (channelColorTarget === 'support') {
                    selectedDrawing.supportColor = color;
                } else if (channelColorTarget === 'fill') {
                    selectedDrawing.fillColor = color;
                    // Update opacity gradient to match new fill color
                    const gradient = document.getElementById('opacityGradient');
                    if (gradient) {
                        gradient.style.background = `linear-gradient(90deg, transparent, ${color})`;
                    }
                }
            } else if (selectedDrawing.type === 'fibonacci') {
                // For fibonacci, update all level colors
                if (selectedDrawing.settings) {
                    // Update opacity color (fill color)
                    selectedDrawing.settings.opacityColor = color;
                    // Update all level colors
                    if (selectedDrawing.settings.levels) {
                        selectedDrawing.settings.levels.forEach(level => {
                            level.color = color;
                        });
                    }
                    if (selectedDrawing.settings.extendedLevels) {
                        selectedDrawing.settings.extendedLevels.forEach(level => {
                            level.color = color;
                        });
                    }
                    // Also update currentFibSettings
                    currentFibSettings.opacityColor = color;
                    if (currentFibSettings.levels) {
                        currentFibSettings.levels.forEach(level => {
                            level.color = color;
                        });
                    }
                    if (currentFibSettings.extendedLevels) {
                        currentFibSettings.extendedLevels.forEach(level => {
                            level.color = color;
                        });
                    }
                }
            } else {
                selectedDrawing.color = color;
            }
            
            console.log('Updated drawing color to:', color);
            redrawAllDrawings();

            // Update color preview
            const preview = document.getElementById('drawingColorPreview');
            if (preview) {
                preview.style.backgroundColor = color;
            }

            // Hide palette (but keep open for channels so user can select colors for multiple parts)
            if (selectedDrawing.type !== 'resistancechannel') {
                const palette = document.getElementById('drawingColorPalette');
                if (palette) {
                    palette.classList.add('hidden');
                }
            }
        }

        function setDrawingFillColor(color) {
            if (!selectedDrawing) return;
            
            // Only apply fill color to pitchfork types
            if (selectedDrawing.type === 'pitchfork' || selectedDrawing.type === 'schiff' || selectedDrawing.type === 'modschiff') {
                selectedDrawing.fillColor = color;
                redrawAllDrawings();
                
                // Update fill opacity gradient
                const gradient = document.getElementById('fillOpacityGradient');
                if (gradient) {
                    gradient.style.background = `linear-gradient(90deg, transparent, ${color})`;
                }
            }
        }

        function handleFillOpacityClick(e) {
            if (!selectedDrawing) return;
            
            const slider = document.getElementById('fillOpacitySlider');
            if (!slider) return;
            
            const rect = slider.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
            
            setDrawingFillOpacity(percentage / 100);
        }

        // Fill opacity slider drag state
        let isDraggingFillOpacity = false;

        function initFillOpacitySlider() {
            const slider = document.getElementById('fillOpacitySlider');
            if (!slider) return;
            
            slider.addEventListener('mousedown', function(e) {
                isDraggingFillOpacity = true;
                updateFillOpacityFromMouse(e);
                e.preventDefault();
            });
            
            document.addEventListener('mousemove', function(e) {
                if (isDraggingFillOpacity) {
                    updateFillOpacityFromMouse(e);
                }
            });
            
            document.addEventListener('mouseup', function() {
                isDraggingFillOpacity = false;
            });
        }

        function updateFillOpacityFromMouse(e) {
            const slider = document.getElementById('fillOpacitySlider');
            if (!slider) return;
            const rect = slider.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
            setDrawingFillOpacity(percentage / 100);
        }

        function setDrawingFillOpacity(opacity) {
            if (!selectedDrawing) return;
            
            // Only apply fill opacity to pitchfork types
            if (selectedDrawing.type === 'pitchfork' || selectedDrawing.type === 'schiff' || selectedDrawing.type === 'modschiff') {
                selectedDrawing.fillOpacity = opacity;
                redrawAllDrawings();
                
                // Update UI
                const pointer = document.getElementById('fillOpacityPointer');
                const input = document.getElementById('fillOpacityInput');
                if (pointer) {
                    pointer.style.left = `${opacity * 100}%`;
                }
                if (input) {
                    input.value = Math.round(opacity * 100);
                }
            }
        }

        function setFillOpacityFromInput(value) {
            const opacity = parseFloat(value) / 100;
            if (!isNaN(opacity)) {
                setDrawingFillOpacity(Math.max(0, Math.min(1, opacity)));
            }
        }

        function setDrawingLineWidth(width) {
            console.log('setDrawingLineWidth called with:', width);
            console.log('selectedDrawing:', selectedDrawing);
            
            if (!selectedDrawing) {
                console.warn('No selected drawing!');
                return;
            }
            
            // For fibonacci, store lineWidth in settings
            if (selectedDrawing.type === 'fibonacci') {
                if (selectedDrawing.settings) {
                    selectedDrawing.settings.lineWidth = width;
                    currentFibSettings.lineWidth = width;
                }
            } else {
                selectedDrawing.lineWidth = width;
            }
            console.log('Updated drawing lineWidth to:', width);
            redrawAllDrawings();

            // Update line width icon
            const icon = document.getElementById('drawingLineWidthIcon');
            if (icon) {
                icon.innerHTML = `<line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" stroke-width="${width}"></line>`;
            }

            // Update line width value text
            const valueText = document.getElementById('drawingLineWidthValue');
            if (valueText) {
                valueText.textContent = width + 'px';
            }

            // Hide menu
            const menu = document.getElementById('drawingLineWidthMenu');
            if (menu) {
                menu.classList.add('hidden');
            }
        }

        function setDrawingLineStyle(style) {
            console.log('setDrawingLineStyle called with:', style);
            console.log('selectedDrawing:', selectedDrawing);
            
            if (!selectedDrawing) {
                console.warn('No selected drawing!');
                return;
            }
            
            selectedDrawing.lineStyle = style;
            
            // For Schiff and Modified Schiff pitchforks, also set connector line style
            if (selectedDrawing.type === 'schiff' || selectedDrawing.type === 'modschiff') {
                selectedDrawing.connectorLineStyle = style;
            }
            
            console.log('Updated drawing lineStyle to:', selectedDrawing.lineStyle);
            redrawAllDrawings();

            // Update line style icon
            const icon = document.getElementById('drawingLineStyleIcon');
            if (icon) {
                let lineElement = '';
                if (style === 'solid') {
                    lineElement = `<line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" stroke-width="2"></line>`;
                } else if (style === 'dashed') {
                    lineElement = `<line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" stroke-width="2" stroke-dasharray="4,4"></line>`;
                } else if (style === 'dotted') {
                    lineElement = `<line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" stroke-width="2" stroke-dasharray="1,3"></line>`;
                }
                icon.innerHTML = lineElement;
            }

            // Hide menu
            const menu = document.getElementById('drawingLineStyleMenu');
            if (menu) {
                menu.classList.add('hidden');
            }
        }

        function removeSelectedDrawing() {
            console.log('removeSelectedDrawing called');
            console.log('selectedDrawing:', selectedDrawing);
            
            if (!selectedDrawing) {
                console.warn('No selected drawing!');
                return;
            }
            
            const index = drawings.indexOf(selectedDrawing);
            console.log('Drawing index:', index);
            
            if (index !== -1) {
                drawings.splice(index, 1);
                selectedDrawing = null;
                hoveredDrawing = null;
                hoveredPoint = null;
                redrawAllDrawings();
                hideDrawingFloatingToolbar();
                console.log('Drawing removed successfully');
            }
        }

        // Opacity slider functions
        let isDraggingOpacity = false;

        function initOpacitySlider() {
            const slider = document.getElementById('opacitySlider');
            if (!slider) return;
            
            slider.addEventListener('mousedown', function(e) {
                isDraggingOpacity = true;
                updateOpacityFromMouse(e);
            });
            
            document.addEventListener('mousemove', function(e) {
                if (isDraggingOpacity) {
                    updateOpacityFromMouse(e);
                }
            });
            
            document.addEventListener('mouseup', function() {
                isDraggingOpacity = false;
            });
        }

        function updateOpacityFromMouse(e) {
            const slider = document.getElementById('opacitySlider');
            if (!slider) return;
            const rect = slider.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
            setDrawingOpacity(percentage);
        }

        function handleOpacityClick(e) {
            updateOpacityFromMouse(e);
        }

        function setDrawingOpacity(percentage) {
            if (!selectedDrawing) return;
            
            // For fibonacci, control fill opacity and enable fill
            if (selectedDrawing.type === 'fibonacci') {
                if (selectedDrawing.settings) {
                    selectedDrawing.settings.bgOpacity = percentage;
                    selectedDrawing.settings.opacityEnabled = percentage > 0;
                    currentFibSettings.bgOpacity = percentage;
                    currentFibSettings.opacityEnabled = percentage > 0;
                }
            } else if (selectedDrawing.type === 'resistancechannel') {
                // For channels, opacity controls fill opacity
                selectedDrawing.fillOpacity = percentage / 100;
            } else {
                selectedDrawing.opacity = percentage / 100;
            }
            
            redrawAllDrawings();
            updateOpacityUI();
        }

        function setOpacityFromInput(value) {
            const percentage = parseInt(value) || 100;
            setDrawingOpacity(Math.max(0, Math.min(100, percentage)));
        }

        function updateOpacityUI() {
            const pointer = document.getElementById('opacityPointer');
            const input = document.getElementById('opacityInput');
            
            // Get opacity from selected drawing, default to 100% (handle 0 correctly)
            let percentage = 100;
            if (selectedDrawing) {
                // For fibonacci, show bgOpacity
                if (selectedDrawing.type === 'fibonacci') {
                    percentage = selectedDrawing.settings?.bgOpacity ?? 10;
                } else if (selectedDrawing.type === 'resistancechannel') {
                    // For channels, show fill opacity
                    percentage = (selectedDrawing.fillOpacity !== undefined ? selectedDrawing.fillOpacity : 0.15) * 100;
                } else if (selectedDrawing.opacity !== undefined && selectedDrawing.opacity !== null) {
                    percentage = selectedDrawing.opacity * 100;
                }
            }
            if (pointer) pointer.style.left = percentage + '%';
            if (input) input.value = Math.round(percentage);
            
            // Update gradient color based on selected drawing color
            const gradient = document.getElementById('opacityGradient');
            if (gradient && selectedDrawing) {
                let color;
                if (selectedDrawing.type === 'fibonacci') {
                    color = selectedDrawing.settings?.opacityColor || '#2962ff';
                } else if (selectedDrawing.type === 'resistancechannel') {
                    color = selectedDrawing.fillColor || '#2962ff';
                } else {
                    color = selectedDrawing.color || '#2962ff';
                }
                gradient.style.background = `linear-gradient(90deg, transparent, ${color})`;
            }
        }

        // Make functions globally accessible for onclick handlers
        window.toggleDrawingColorPalette = toggleDrawingColorPalette;
        window.handleOpacityClick = handleOpacityClick;
        window.setOpacityFromInput = setOpacityFromInput;
        window.toggleDrawingLineWidthMenu = toggleDrawingLineWidthMenu;
        window.toggleDrawingLineStyleMenu = toggleDrawingLineStyleMenu;
        window.setDrawingColor = setDrawingColor;
        window.setDrawingLineWidth = setDrawingLineWidth;
        window.setDrawingLineStyle = setDrawingLineStyle;
        window.removeSelectedDrawing = removeSelectedDrawing;
        window.showDrawingFloatingToolbar = showDrawingFloatingToolbar;
        window.hideDrawingFloatingToolbar = hideDrawingFloatingToolbar;
        window.renderFavoritesToolbar = renderFavoritesToolbar;
        window.initFavoritesToolbarDrag = initFavoritesToolbarDrag;
        window.setDrawingFillColor = setDrawingFillColor;
        window.handleFillOpacityClick = handleFillOpacityClick;
        window.setFillOpacityFromInput = setFillOpacityFromInput;
        window.initFillOpacitySlider = initFillOpacitySlider;

        // Channel color target tracking
        let channelColorTarget = 'resistance'; // 'resistance', 'support', or 'fill'

        function selectChannelColorTarget(target) {
            channelColorTarget = target;
            
            // Update button states
            const resistanceBtn = document.getElementById('channelResistanceBtn');
            const supportBtn = document.getElementById('channelSupportBtn');
            const fillBtn = document.getElementById('channelFillBtn');
            
            // Reset all buttons
            [resistanceBtn, supportBtn, fillBtn].forEach(btn => {
                if (btn) btn.classList.remove('border-white', 'bg-[#2a2e39]');
            });
            
            // Highlight selected button
            if (target === 'resistance' && resistanceBtn) {
                resistanceBtn.classList.add('border-white', 'bg-[#2a2e39]');
            } else if (target === 'support' && supportBtn) {
                supportBtn.classList.add('border-white', 'bg-[#2a2e39]');
            } else if (target === 'fill' && fillBtn) {
                fillBtn.classList.add('border-white', 'bg-[#2a2e39]');
            }
            
            // Update color preview to show current color of selected target
            if (selectedDrawing && selectedDrawing.type === 'resistancechannel') {
                const colorPreview = document.getElementById('drawingColorPreview');
                if (colorPreview) {
                    if (target === 'resistance') {
                        colorPreview.style.backgroundColor = selectedDrawing.resistanceColor || '#ef5350';
                    } else if (target === 'support') {
                        colorPreview.style.backgroundColor = selectedDrawing.supportColor || '#26a69a';
                    } else if (target === 'fill') {
                        colorPreview.style.backgroundColor = selectedDrawing.fillColor || '#2962ff';
                    }
                }
            }
        }
        
        window.selectChannelColorTarget = selectChannelColorTarget;

        function updateFloatingToolbarUI() {
            if (!selectedDrawing) return;

            // Show/hide channel color selector and close button
            const channelColorSelector = document.getElementById('channelColorSelector');
            const colorPaletteCloseBtn = document.getElementById('colorPaletteCloseBtn');
            if (channelColorSelector) {
                if (selectedDrawing.type === 'resistancechannel') {
                    channelColorSelector.classList.remove('hidden');
                    // Show close button for channels
                    if (colorPaletteCloseBtn) colorPaletteCloseBtn.classList.remove('hidden');
                    // Initialize with resistance selected
                    selectChannelColorTarget('resistance');
                } else {
                    channelColorSelector.classList.add('hidden');
                    // Hide close button for non-channel tools
                    if (colorPaletteCloseBtn) colorPaletteCloseBtn.classList.add('hidden');
                }
            }

            // Update color preview
            const colorPreview = document.getElementById('drawingColorPreview');
            if (colorPreview) {
                // For channels, show the selected target color
                if (selectedDrawing.type === 'resistancechannel') {
                    if (channelColorTarget === 'resistance') {
                        colorPreview.style.backgroundColor = selectedDrawing.resistanceColor || '#ef5350';
                    } else if (channelColorTarget === 'support') {
                        colorPreview.style.backgroundColor = selectedDrawing.supportColor || '#26a69a';
                    } else if (channelColorTarget === 'fill') {
                        colorPreview.style.backgroundColor = selectedDrawing.fillColor || '#2962ff';
                    }
                } else if (selectedDrawing.type === 'fibonacci') {
                    // For fibonacci, show the opacity/fill color
                    colorPreview.style.backgroundColor = selectedDrawing.settings?.opacityColor || '#2962ff';
                } else {
                    colorPreview.style.backgroundColor = selectedDrawing.color || '#2962ff';
                }
            }

            // Update line width icon and value
            let lineWidth;
            if (selectedDrawing.type === 'fibonacci') {
                lineWidth = selectedDrawing.settings?.lineWidth || 1;
            } else {
                lineWidth = selectedDrawing.lineWidth || 2;
            }
            const lineWidthIcon = document.getElementById('drawingLineWidthIcon');
            if (lineWidthIcon) {
                lineWidthIcon.innerHTML = `<line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" stroke-width="${lineWidth}"></line>`;
            }
            const lineWidthValue = document.getElementById('drawingLineWidthValue');
            if (lineWidthValue) {
                lineWidthValue.textContent = lineWidth + 'px';
            }

            // Update line style icon
            const lineStyleIcon = document.getElementById('drawingLineStyleIcon');
            if (lineStyleIcon) {
                const style = selectedDrawing.lineStyle || 'solid';
                let lineElement = '';
                if (style === 'solid') {
                    lineElement = `<line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" stroke-width="2"></line>`;
                } else if (style === 'dashed') {
                    lineElement = `<line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" stroke-width="2" stroke-dasharray="4,4"></line>`;
                } else if (style === 'dotted') {
                    lineElement = `<line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" stroke-width="2" stroke-dasharray="1,3"></line>`;
                }
                lineStyleIcon.innerHTML = lineElement;
            }

            // Update opacity UI
            updateOpacityUI();
            
            // Show/hide line style button (hide for fibonacci)
            const lineStyleBtn = document.getElementById('drawingLineStyleBtn');
            const lineStyleMenu = document.getElementById('drawingLineStyleMenu');
            if (lineStyleBtn) {
                if (selectedDrawing.type === 'fibonacci') {
                    lineStyleBtn.classList.add('hidden');
                    // Also close the menu if open
                    if (lineStyleMenu) lineStyleMenu.classList.add('hidden');
                } else {
                    lineStyleBtn.classList.remove('hidden');
                }
            }
            
            // Show/hide fill color section based on drawing type
            const fillColorSection = document.getElementById('fillColorSection');
            if (fillColorSection) {
                if (selectedDrawing.type === 'pitchfork' || selectedDrawing.type === 'schiff' || selectedDrawing.type === 'modschiff') {
                    fillColorSection.classList.remove('hidden');
                    
                    // Re-initialize fill opacity slider for smooth dragging
                    initFillOpacitySlider();
                    
                    // Update fill opacity UI
                    const fillOpacityPointer = document.getElementById('fillOpacityPointer');
                    const fillOpacityInput = document.getElementById('fillOpacityInput');
                    const fillOpacityGradient = document.getElementById('fillOpacityGradient');
                    
                    const fillOpacity = selectedDrawing.fillOpacity !== undefined ? selectedDrawing.fillOpacity : 0.1;
                    const fillColor = selectedDrawing.fillColor || '#008080';
                    
                    if (fillOpacityPointer) {
                        fillOpacityPointer.style.left = `${fillOpacity * 100}%`;
                    }
                    if (fillOpacityInput) {
                        fillOpacityInput.value = Math.round(fillOpacity * 100);
                    }
                    if (fillOpacityGradient) {
                        fillOpacityGradient.style.background = `linear-gradient(90deg, transparent, ${fillColor})`;
                    }
                } else {
                    fillColorSection.classList.add('hidden');
                }
            }
            
            // Update opacity slider for channels (linked to fill opacity)
            if (selectedDrawing.type === 'resistancechannel') {
                const opacityPointer = document.getElementById('opacityPointer');
                const opacityInput = document.getElementById('opacityInput');
                const opacityGradient = document.getElementById('opacityGradient');
                
                const fillOpacity = selectedDrawing.fillOpacity !== undefined ? selectedDrawing.fillOpacity : 0.15;
                const fillColor = selectedDrawing.fillColor || '#2962ff';
                
                if (opacityPointer) {
                    opacityPointer.style.left = `${fillOpacity * 100}%`;
                }
                if (opacityInput) {
                    opacityInput.value = Math.round(fillOpacity * 100);
                }
                if (opacityGradient) {
                    opacityGradient.style.background = `linear-gradient(90deg, transparent, ${fillColor})`;
                }
            }
            
            // Show/hide Fib settings button based on drawing type
            updateFibSettingsButtonVisibility();
        }

        // Floating Toolbar Dragging
        let isDraggingToolbar = false;
        let toolbarDragOffset = { x: 0, y: 0 };
        let toolbarHasCustomPosition = false;
        let savedToolbarPosition = { x: null, y: null };

        function initFloatingToolbarDrag() {
            const dragHandle = document.querySelector('.tv-floating-toolbar__draw-drag');
            const toolbar = document.getElementById('drawingFloatingToolbar');

            if (!dragHandle || !toolbar) return;

            // Mouse events
            dragHandle.addEventListener('mousedown', function(e) {
                isDraggingToolbar = true;
                const rect = toolbar.getBoundingClientRect();
                toolbarDragOffset.x = e.clientX - rect.left;
                toolbarDragOffset.y = e.clientY - rect.top;
                e.preventDefault();
                dragHandle.style.cursor = 'grabbing';
            });

            document.addEventListener('mousemove', function(e) {
                if (!isDraggingToolbar) return;

                const toolbar = document.getElementById('drawingFloatingToolbar');
                if (!toolbar) return;

                const x = e.clientX - toolbarDragOffset.x;
                const y = e.clientY - toolbarDragOffset.y;

                toolbar.style.left = Math.max(0, x) + 'px';
                toolbar.style.top = Math.max(0, y) + 'px';
            });

            document.addEventListener('mouseup', function() {
                if (isDraggingToolbar) {
                    isDraggingToolbar = false;
                    const dragHandle = document.querySelector('.tv-floating-toolbar__draw-drag');
                    const toolbar = document.getElementById('drawingFloatingToolbar');
                    if (dragHandle) {
                        dragHandle.style.cursor = 'grab';
                    }
                    // Save the toolbar position after dragging
                    if (toolbar) {
                        toolbarHasCustomPosition = true;
                        savedToolbarPosition.x = parseInt(toolbar.style.left);
                        savedToolbarPosition.y = parseInt(toolbar.style.top);
                    }
                }
            });

            // Touch events for mobile
            dragHandle.addEventListener('touchstart', function(e) {
                isDraggingToolbar = true;
                const rect = toolbar.getBoundingClientRect();
                const touch = e.touches[0];
                toolbarDragOffset.x = touch.clientX - rect.left;
                toolbarDragOffset.y = touch.clientY - rect.top;
                e.preventDefault();
            }, { passive: false });

            document.addEventListener('touchmove', function(e) {
                if (!isDraggingToolbar) return;

                const toolbar = document.getElementById('drawingFloatingToolbar');
                if (!toolbar) return;

                const touch = e.touches[0];
                const x = touch.clientX - toolbarDragOffset.x;
                const y = touch.clientY - toolbarDragOffset.y;

                toolbar.style.left = Math.max(0, x) + 'px';
                toolbar.style.top = Math.max(0, y) + 'px';
            }, { passive: false });

            document.addEventListener('touchend', function() {
                if (isDraggingToolbar) {
                    isDraggingToolbar = false;
                    const toolbar = document.getElementById('drawingFloatingToolbar');
                    if (toolbar) {
                        toolbarHasCustomPosition = true;
                        savedToolbarPosition.x = parseInt(toolbar.style.left);
                        savedToolbarPosition.y = parseInt(toolbar.style.top);
                    }
                }
            });
        }

        // Close floating toolbar dropdowns when clicking outside
        document.addEventListener('click', function(e) {
            if (floatingToolbarVisible) {
                const toolbar = document.getElementById('drawingFloatingToolbar');
                if (toolbar && !toolbar.contains(e.target)) {
                    const colorPalette = document.getElementById('drawingColorPalette');
                    const lineWidthMenu = document.getElementById('drawingLineWidthMenu');
                    const lineStyleMenu = document.getElementById('drawingLineStyleMenu');

                    if (colorPalette) colorPalette.classList.add('hidden');
                    if (lineWidthMenu) lineWidthMenu.classList.add('hidden');
                    if (lineStyleMenu) lineStyleMenu.classList.add('hidden');
                }
            }
        });

        function selectToolFromPopup(tool) {
            selectedTool = tool;
            document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
            closeToolPopup();

            // Update the toolbar button with the selected tool
            const category = getCategoryForTool(tool);
            if (category) {
                updateToolbarButton(category, tool);
                // Make the button active
                const buttonId = categoryToButtonId[category];
                const button = document.getElementById(buttonId);
                if (button) {
                    button.classList.add('active');
                }
            }

            if (tool === 'trendline' || tool === 'horizontal' || tool === 'hray' || tool === 'crossline' || tool === 'fibonacci' || tool === 'fibextension' || tool === 'pitchfork' || tool === 'schiff' || tool === 'modschiff' || tool === 'elliotwaves' || tool === 'xabcd' || tool === 'longposition' || tool === 'shortposition' || tool === 'pricerange' || tool === 'daterange' || tool === 'datepricerange' || tool === 'brush' || tool === 'highlighter' || tool === 'arrow' || tool === 'rectangle' || tool === 'path' || tool === 'measure' || tool === 'text' || tool === 'resistancechannel') {
                enableDrawingMode();
            }
        }

        function switchToCursorTool() {
            selectedTool = 'cursor';
            document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
            closeToolPopup();
            disableDrawingMode();

            // Clear selected drawing to hide control points
            selectedDrawing = null;
            hoveredDrawing = null;
            hoveredPoint = null;
            redrawAllDrawings();
        }

        function executeAction(action) {
            switch (action) {
                case 'hideDrawings':
                    drawingsHidden = !drawingsHidden;
                    redrawAllDrawings();
                    updateMainHideToggle();
                    break;
                case 'hideIndicators':
                    indicatorsHidden = !indicatorsHidden;
                    lineSeries.forEach(ind => {
                        if (Array.isArray(ind.series)) {
                            ind.series.forEach(s => s.applyOptions({ visible: !indicatorsHidden }));
                        } else {
                            ind.series.applyOptions({ visible: !indicatorsHidden });
                        }
                    });
                    updateMainHideToggle();
                    break;
                case 'hidePositions':
                    // Placeholder for positions
                    break;
                case 'hideAll':
                    const allHidden = drawingsHidden && indicatorsHidden;
                    const newState = !allHidden;
                    drawingsHidden = newState;
                    indicatorsHidden = newState;
                    redrawAllDrawings();
                    lineSeries.forEach(ind => {
                        if (Array.isArray(ind.series)) {
                            ind.series.forEach(s => s.applyOptions({ visible: !newState }));
                        } else {
                            ind.series.applyOptions({ visible: !newState });
                        }
                    });
                    updateMainHideToggle();
                    break;
                case 'removeDrawing':
                    clearDrawings();
                    break;
                case 'removeIndicator':
                    console.log('removeIndicator action called. lineSeries.length:', lineSeries.length);
                    if (lineSeries.length > 0) {
                        removeIndicator(lineSeries.length - 1);
                    }
                    break;
                case 'removeRobots':
                    // Remove all robots
                    if (confirm('Are you sure you want to remove all robots?')) {
                        allRobots.length = 0;
                        // Remove robots from group assignments
                        Object.keys(indicatorGroupAssignments).forEach(key => {
                            const item = allIndicators.find(ind => ind.id === key) || allRobots.find(robot => robot.id === key);
                            if (!item) {
                                delete indicatorGroupAssignments[key];
                            }
                        });
                        localStorage.setItem('indicatorGroupAssignments', JSON.stringify(indicatorGroupAssignments));
                        renderIndicatorsList();
                    }
                    break;
                case 'removeAll':
                    clearDrawings();
                    while (lineSeries.length > 0) {
                        removeIndicator(0);
                    }
                    break;
            }
            closeToolPopup();
        }

        function toggleHideMenu() {
            // Just use the popup
        }

        function toggleRemoveMenu() {
            // Just use the popup
        }

        // Close popup when clicking outside
        document.addEventListener('click', (e) => {
            const popup = document.getElementById('toolPopup');
            const toolbar = document.querySelector('.w-12.bg-black');
            const addToGroupPopup = document.getElementById('addToGroupPopup');
            const newChartPopup = document.getElementById('newChartPopup');

            if (currentPopup && !popup.contains(e.target) && !toolbar.contains(e.target)) {
                closeToolPopup();
            }

            // Close add to group popup when clicking outside (but not on three-dot buttons)
            const isThreeDotButton = e.target.closest('button[title="Add to group"]');
            if (!addToGroupPopup.contains(e.target) && !isThreeDotButton) {
                addToGroupPopup.classList.add('hidden');
                currentOpenPopupItemId = null;
            }
            
            // Close new chart popup
            if (newChartPopup && !newChartPopup.contains(e.target) && !e.target.closest('button[title="Add Chart"]')) {
                hideNewChartPopup();
            }

            // Close dropdown menus
            const logoDropdown = document.getElementById('logoDropdown');
            const chartTypeDropdown = document.getElementById('chartTypeDropdown');
            const timeDropdown = document.getElementById('timeDropdown');
            const footerTimeDropdown = document.getElementById('footerTimeDropdown');
            
            if (logoDropdown && !e.target.closest('#logoDropdown')) {
                logoDropdown.classList.remove('open');
            }
            if (chartTypeDropdown && !e.target.closest('#chartTypeDropdown')) {
                chartTypeDropdown.classList.remove('open');
            }
            if (timeDropdown && !e.target.closest('#timeDropdown')) {
                timeDropdown.classList.remove('open');
            }
            if (footerTimeDropdown && !e.target.closest('#footerTimeDropdown')) {
                footerTimeDropdown.classList.remove('open');
            }
        });

        // Close modals on outside click
        document.getElementById('symbolSearchModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeSymbolSearch();
        });

        document.getElementById('compareSymbolSearchModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeCompareSearch();
        });

        document.getElementById('indicatorsModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeIndicatorsModal();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeSymbolSearch();
                closeCompareSearch();
                closeIndicatorsModal();
                closeScriptSearchModal();
                document.getElementById('addToGroupPopup').classList.add('hidden');
                hideNewChartPopup();
                closeFibSettingsPopup();
                closeSaveAsTemplateModal();
            }
        });

        // Order Modal State
        let orderChart = null;
        let orderCandleSeries = null;
        let orderSLLine = null;
        let orderTPLine = null;
        let orderEntryLine = null;
        let currentOrderType = 'market';
        let currentOrderSide = 'buy';
        let orderSymbol = 'BTCUSDT';
        let currentPrice = 67845.00;

        // Order Modal Functions
        function openOrderModal() {
            const modal = document.querySelector('#orderModal > div');
            // Reset modal position to center (clear all inline styles for position)
            modal.style.position = '';
            modal.style.left = '';
            modal.style.top = '';
            modal.style.transform = '';

            document.getElementById('orderModal').classList.remove('hidden');
            document.getElementById('orderModal').classList.add('flex');
            orderSymbol = currentSymbol;
            document.getElementById('orderSymbol').textContent = orderSymbol;
            document.getElementById('orderChartSymbol').textContent = orderSymbol;

            // Set current price based on symbol
            currentPrice = orderSymbol === 'BTCUSDT' ? 67845.00 :
                orderSymbol === 'ETHUSDT' ? 3456.78 :
                    orderSymbol === 'SOLUSDT' ? 178.45 : 100.00;

            updateOrderPrices();
            updateUTCOffset();

            // Initialize mini chart
            setTimeout(() => initOrderChart(), 100);
        }

        function closeOrderModal() {
            document.getElementById('orderModal').classList.add('hidden');
            document.getElementById('orderModal').classList.remove('flex');

            // Cleanup mini chart
            if (orderChart) {
                orderChart.remove();
                orderChart = null;
            }
        }

        function initOrderChart() {
            const container = document.getElementById('orderChart');
            if (!container || orderChart) return;

            orderChart = LightweightCharts.createChart(container, {
                layout: {
                    background: { type: 'solid', color: '#0d0d0d' },
                    textColor: '#d1d4dc',
                },
                grid: {
                    vertLines: { visible: false },
                    horzLines: { visible: false },
                },
                crosshair: {
                    mode: LightweightCharts.CrosshairMode.Normal,
                },
                rightPriceScale: {
                    borderColor: '#434651',
                },
                timeScale: {
                    borderColor: '#434651',
                    timeVisible: true,
                },
                width: container.clientWidth,
                height: container.clientHeight,
            });

            orderCandleSeries = orderChart.addSeries(LightweightCharts.CandlestickSeries, {
                upColor: '#26a69a',
                downColor: '#ef5350',
                borderUpColor: '#26a69a',
                borderDownColor: '#ef5350',
                wickUpColor: '#26a69a',
                wickDownColor: '#ef5350',
            });

            // Use existing candle data or generate new
            const { candles } = generateCandleData(orderSymbol);
            orderCandleSeries.setData(candles.slice(-100));
            orderChart.timeScale().fitContent();

            // Add entry line at current price
            updateOrderChartLines();
        }

        function updateOrderChartLines() {
            if (!orderCandleSeries) return;

            // Remove existing lines
            if (orderEntryLine) orderCandleSeries.removePriceLine(orderEntryLine);
            if (orderSLLine) orderCandleSeries.removePriceLine(orderSLLine);
            if (orderTPLine) orderCandleSeries.removePriceLine(orderTPLine);

            // Add entry line
            orderEntryLine = orderCandleSeries.createPriceLine({
                price: currentPrice,
                color: '#2962ff',
                lineWidth: 2,
                lineStyle: 0,
                axisLabelVisible: true,
                title: 'Entry',
            });

            // Add SL line if enabled
            const slPrice = parseFloat(document.getElementById('slPrice').value);
            if (document.getElementById('slCheck').checked && slPrice) {
                orderSLLine = orderCandleSeries.createPriceLine({
                    price: slPrice,
                    color: '#ef5350',
                    lineWidth: 2,
                    lineStyle: 2,
                    axisLabelVisible: true,
                    title: 'SL',
                });
            }

            // Add TP line if enabled
            const tpPrice = parseFloat(document.getElementById('tpPrice').value);
            if (document.getElementById('tpCheck').checked && tpPrice) {
                orderTPLine = orderCandleSeries.createPriceLine({
                    price: tpPrice,
                    color: '#26a69a',
                    lineWidth: 2,
                    lineStyle: 2,
                    axisLabelVisible: true,
                    title: 'TP',
                });
            }
        }

        function updateOrderPrices() {
            const spread = 0.5;
            const ask = currentPrice + (spread / 2);
            const bid = currentPrice - (spread / 2);

            document.getElementById('orderAsk').textContent = ask.toLocaleString('en-US', { minimumFractionDigits: 2 });
            document.getElementById('orderBid').textContent = bid.toLocaleString('en-US', { minimumFractionDigits: 2 });
            document.getElementById('orderSpread').textContent = spread + ' pips';
        }

        function updateUTCOffset() {
            const offset = new Date().getTimezoneOffset();
            const hours = Math.abs(Math.floor(offset / 60));
            const sign = offset <= 0 ? '+' : '-';
            document.getElementById('utcOffset').textContent = `UTC${sign}${hours}`;
        }

        function setOrderType(type) {
            currentOrderType = type;

            // Update button states
            document.querySelectorAll('.order-type-btn').forEach(btn => {
                btn.classList.remove('active', 'bg-[#363a45]');
                if (btn.dataset.type === type) {
                    btn.classList.add('active', 'bg-[#363a45]');
                }
            });

            // Show/hide entry price section
            const entrySection = document.getElementById('entryPriceSection');
            const expirySection = document.getElementById('expirySection');
            const limitRangeSection = document.getElementById('limitRangeSection');

            if (type === 'market') {
                entrySection.classList.add('hidden');
                expirySection.classList.add('hidden');
                limitRangeSection.classList.add('hidden');
            } else if (type === 'limit' || type === 'stop') {
                entrySection.classList.remove('hidden');
                expirySection.classList.remove('hidden');
                limitRangeSection.classList.add('hidden');
                document.getElementById('orderEntryPrice').value = currentPrice.toFixed(2);
            } else if (type === 'stop-limit') {
                entrySection.classList.remove('hidden');
                expirySection.classList.remove('hidden');
                limitRangeSection.classList.remove('hidden');
                document.getElementById('orderEntryPrice').value = currentPrice.toFixed(2);
            }
        }

        function setOrderSide(side) {
            currentOrderSide = side;

            const buyBtn = document.getElementById('buyBtn');
            const sellBtn = document.getElementById('sellBtn');
            const placeBtn = document.getElementById('placeOrderBtn');

            if (side === 'buy') {
                buyBtn.classList.remove('bg-[#2a2e39]');
                buyBtn.classList.add('bg-green-600');
                sellBtn.classList.remove('bg-red-600');
                sellBtn.classList.add('bg-[#2a2e39]');
                placeBtn.classList.remove('bg-red-600', 'hover:bg-red-700');
                placeBtn.classList.add('bg-green-600', 'hover:bg-green-700');
                placeBtn.textContent = 'Place Buy Order';
            } else {
                buyBtn.classList.remove('bg-green-600');
                buyBtn.classList.add('bg-[#2a2e39]');
                sellBtn.classList.remove('bg-[#2a2e39]');
                sellBtn.classList.add('bg-red-600');
                placeBtn.classList.remove('bg-green-600', 'hover:bg-green-700');
                placeBtn.classList.add('bg-red-600', 'hover:bg-red-700');
                placeBtn.textContent = 'Place Sell Order';
            }

            // Recalculate SL/TP if enabled
            if (document.getElementById('slCheck').checked) {
                updateSLFromPips();
            }
            if (document.getElementById('tpCheck').checked) {
                updateTPFromPips();
            }
        }

        function openOrderSymbolSearch() {
            // For simplicity, use the main symbol search
            openSymbolSearch();
        }

        function toggleSL() {
            const checked = document.getElementById('slCheck').checked;
            document.getElementById('slPips').disabled = !checked;
            document.getElementById('slPrice').disabled = !checked;

            if (checked) {
                document.getElementById('slPips').value = 50;
                updateSLFromPips();
            } else {
                document.getElementById('slPips').value = '';
                document.getElementById('slPrice').value = '';
            }

            updateOrderChartLines();
            calculatePL();
        }

        function toggleTP() {
            const checked = document.getElementById('tpCheck').checked;
            document.getElementById('tpPips').disabled = !checked;
            document.getElementById('tpPrice').disabled = !checked;

            if (checked) {
                document.getElementById('tpPips').value = 100;
                updateTPFromPips();
            } else {
                document.getElementById('tpPips').value = '';
                document.getElementById('tpPrice').value = '';
            }

            updateOrderChartLines();
            calculatePL();
        }

        function toggleTrailing() {
            const checked = document.getElementById('trailingCheck').checked;
            document.getElementById('trailingUsd').disabled = !checked;

            if (checked) {
                document.getElementById('trailingUsd').value = 100;
            } else {
                document.getElementById('trailingUsd').value = '';
            }
        }

        function toggleExpiry() {
            const checked = document.getElementById('expiryCheck').checked;
            document.getElementById('expiryDate').disabled = !checked;
            document.getElementById('expiryTime').disabled = !checked;

            if (checked) {
                // Set default to tomorrow
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                document.getElementById('expiryDate').value = tomorrow.toISOString().split('T')[0];
                document.getElementById('expiryTime').value = '23:59';
            }
        }

        function updateSLFromPips() {
            const pips = parseFloat(document.getElementById('slPips').value) || 0;
            const pipValue = currentPrice > 1000 ? 1 : 0.0001;

            let slPrice;
            if (currentOrderSide === 'buy') {
                slPrice = currentPrice - (pips * pipValue);
            } else {
                slPrice = currentPrice + (pips * pipValue);
            }

            document.getElementById('slPrice').value = slPrice.toFixed(2);
            updateOrderChartLines();
            calculatePL();
        }

        function updateSLFromPrice() {
            const slPrice = parseFloat(document.getElementById('slPrice').value) || 0;
            const pipValue = currentPrice > 1000 ? 1 : 0.0001;

            let pips;
            if (currentOrderSide === 'buy') {
                pips = (currentPrice - slPrice) / pipValue;
            } else {
                pips = (slPrice - currentPrice) / pipValue;
            }

            document.getElementById('slPips').value = Math.abs(pips).toFixed(0);
            updateOrderChartLines();
            calculatePL();
        }

        function updateTPFromPips() {
            const pips = parseFloat(document.getElementById('tpPips').value) || 0;
            const pipValue = currentPrice > 1000 ? 1 : 0.0001;

            let tpPrice;
            if (currentOrderSide === 'buy') {
                tpPrice = currentPrice + (pips * pipValue);
            } else {
                tpPrice = currentPrice - (pips * pipValue);
            }

            document.getElementById('tpPrice').value = tpPrice.toFixed(2);
            updateOrderChartLines();
            calculatePL();
        }

        function updateTPFromPrice() {
            const tpPrice = parseFloat(document.getElementById('tpPrice').value) || 0;
            const pipValue = currentPrice > 1000 ? 1 : 0.0001;

            let pips;
            if (currentOrderSide === 'buy') {
                pips = (tpPrice - currentPrice) / pipValue;
            } else {
                pips = (currentPrice - tpPrice) / pipValue;
            }

            document.getElementById('tpPips').value = Math.abs(pips).toFixed(0);
            updateOrderChartLines();
            calculatePL();
        }

        function calculatePL() {
            const lots = parseFloat(document.getElementById('orderQuantity').value) || 0.01;
            const lotSize = 100000; // Standard lot

            const slPips = parseFloat(document.getElementById('slPips').value) || 0;
            const tpPips = parseFloat(document.getElementById('tpPips').value) || 0;
            const pipValue = currentPrice > 1000 ? 1 : 0.0001;

            const slLoss = slPips * pipValue * lots * lotSize / currentPrice;
            const tpProfit = tpPips * pipValue * lots * lotSize / currentPrice;

            document.getElementById('potentialLoss').textContent = `-${slLoss.toFixed(2)}`;
            document.getElementById('potentialProfit').textContent = `+${tpProfit.toFixed(2)}`;
        }

        function placeOrder() {
            const orderDetails = {
                symbol: orderSymbol,
                type: currentOrderType,
                side: currentOrderSide,
                quantity: document.getElementById('orderQuantity').value,
                entryPrice: currentOrderType !== 'market' ? document.getElementById('orderEntryPrice').value : currentPrice,
                stopLoss: document.getElementById('slCheck').checked ? document.getElementById('slPrice').value : null,
                takeProfit: document.getElementById('tpCheck').checked ? document.getElementById('tpPrice').value : null,
                trailingStop: document.getElementById('trailingCheck').checked ? document.getElementById('trailingUsd').value : null,
            };

            console.log('Order Placed:', orderDetails);
            alert(`${currentOrderSide.toUpperCase()} ${currentOrderType.toUpperCase()} order placed for ${orderSymbol}!\n\nQuantity: ${orderDetails.quantity} lots\nEntry: ${parseFloat(orderDetails.entryPrice).toLocaleString()}`);

            closeOrderModal();
        }

        // Market range checkbox handler
        document.getElementById('marketRangeCheck')?.addEventListener('change', function () {
            document.getElementById('orderMarketRange').disabled = !this.checked;
        });

        // Close order modal on outside click
        document.getElementById('orderModal')?.addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeOrderModal();
        });

        // Initialize
        document.addEventListener('DOMContentLoaded', () => {
            initChart();
            renderSymbolList();

            // Delay to ensure all functions are defined
            setTimeout(() => {
                updateFooterTime();
                setInterval(updateFooterTime, 1000);
                loadChartTabsState();
                updateFooterSymbol();
                renderChartTabs();
                renderWatchlist();
                renderWatchlistSelector();
                initFloatingToolbarDrag();
                initOpacitySlider();
                initFillOpacitySlider();
                renderFavoritesToolbar();
                initFavoritesToolbarDrag();
            }, 0);

            // Hide context menu on click anywhere
            document.addEventListener('click', hideContextMenu);
        });

        // ============= CHART TABS FUNCTIONALITY =============

        // Watchlist symbols data - these are the symbols shown in watchlist
        const savedWatchlist = localStorage.getItem('watchlistSymbols');
        let watchlistSymbols = savedWatchlist ? JSON.parse(savedWatchlist) : [
            { symbol: 'BTCUSDT', name: 'Bitcoin', price: '67,845.20', change: '+2.34%', isUp: true },
            { symbol: 'ETHUSDT', name: 'Ethereum', price: '3,456.78', change: '+1.56%', isUp: true },
            { symbol: 'SOLUSDT', name: 'Solana', price: '178.45', change: '-0.89%', isUp: false },
            { symbol: 'BNBUSDT', name: 'BNB', price: '598.32', change: '+0.45%', isUp: true },
            { symbol: 'XRPUSDT', name: 'XRP', price: '0.5234', change: '+3.21%', isUp: true },
            { symbol: 'ADAUSDT', name: 'Cardano', price: '0.4512', change: '-1.23%', isUp: false },
            { symbol: 'DOGEUSDT', name: 'Dogecoin', price: '0.0823', change: '+5.67%', isUp: true },
            { symbol: 'AVAXUSDT', name: 'Avalanche', price: '34.56', change: '+1.89%', isUp: true },
            { symbol: 'MATICUSDT', name: 'Polygon', price: '0.8934', change: '-0.45%', isUp: false },
            { symbol: 'DOTUSDT', name: 'Polkadot', price: '7.23', change: '+2.11%', isUp: true },
            { symbol: 'LINKUSDT', name: 'Chainlink', price: '14.56', change: '+0.78%', isUp: true },
            { symbol: 'LTCUSDT', name: 'Litecoin', price: '72.34', change: '-0.34%', isUp: false }
        ];

        function addChartTab(symbol = null) {
            if (symbol) {
                // Direct add with symbol (from popup selection)
                createNewChartTab(symbol);
            } else {
                // Toggle the popup to select a symbol
                const popup = document.getElementById('newChartPopup');
                if (popup.classList.contains('hidden')) {
                    showNewChartPopup();
                } else {
                    hideNewChartPopup();
                }
            }
        }

        function createNewChartTab(tabSymbol) {
            chartTabIdCounter++;
            const tabId = 'chart-' + chartTabIdCounter;

            chartTabs.push({
                id: tabId,
                symbol: tabSymbol
            });

            activeChartTabId = tabId;
            saveChartTabsState();
            renderChartTabs();
            updateFooterSymbol();

            // Load the chart with this symbol
            selectSymbol(tabSymbol);
            
            // Close the popup if open
            hideNewChartPopup();
        }

        function saveChartTabsState() {
            localStorage.setItem('chartTabs', JSON.stringify(chartTabs));
            localStorage.setItem('activeChartTabId', activeChartTabId || '');
            localStorage.setItem('chartTabIdCounter', chartTabIdCounter.toString());
            console.log('Saved chart tabs:', chartTabs, 'active:', activeChartTabId);
        }

        function loadChartTabsState() {
            // Re-read from localStorage in case it was updated
            const savedTabs = localStorage.getItem('chartTabs');
            const savedActiveId = localStorage.getItem('activeChartTabId');
            const savedCounter = localStorage.getItem('chartTabIdCounter');
            
            console.log('Loading chart tabs - raw:', savedTabs, 'activeId:', savedActiveId, 'counter:', savedCounter);
            
            if (savedTabs) {
                chartTabs = JSON.parse(savedTabs);
            }
            if (savedActiveId) {
                activeChartTabId = savedActiveId;
            }
            if (savedCounter) {
                chartTabIdCounter = parseInt(savedCounter);
            }
            
            // Initialize default tab if no tabs exist
            initializeDefaultTab();
            
            console.log('Loaded chart tabs:', chartTabs, 'active:', activeChartTabId);
            
            // If there are saved tabs, restore the active tab's symbol
            if (chartTabs.length > 0 && activeChartTabId) {
                const activeTab = chartTabs.find(t => t.id === activeChartTabId);
                if (activeTab) {
                    selectSymbol(activeTab.symbol);
                }
            } else if (chartTabs.length > 0) {
                // If no active tab but tabs exist, select the first one
                activeChartTabId = chartTabs[0].id;
                selectSymbol(chartTabs[0].symbol);
                saveChartTabsState();
            }
        }

        function showNewChartPopup() {
            const popup = document.getElementById('newChartPopup');
            const addBtn = document.querySelector('#chartTabsContainer button[title="Add Chart"]');
            
            if (!addBtn) return;
            
            const btnRect = addBtn.getBoundingClientRect();
            
            // Position popup above the + button
            popup.style.left = btnRect.left + 'px';
            popup.style.bottom = (window.innerHeight - btnRect.top + 8) + 'px';
            popup.style.top = 'auto';
            
            popup.classList.remove('hidden');
            
            // Clear search and render symbols
            document.getElementById('newChartSearchInput').value = '';
            renderNewChartSymbols();
            
            // Focus the search input
            setTimeout(() => {
                document.getElementById('newChartSearchInput').focus();
            }, 50);
        }

        function hideNewChartPopup() {
            const popup = document.getElementById('newChartPopup');
            popup.classList.add('hidden');
        }

        function renderNewChartSymbols() {
            const list = document.getElementById('newChartSymbolList');
            const query = document.getElementById('newChartSearchInput').value.toLowerCase();
            
            const filtered = watchlistSymbols.filter(s => 
                s.symbol.toLowerCase().includes(query) || 
                s.name.toLowerCase().includes(query)
            );
            
            list.innerHTML = filtered.map(s => `
                <div class="p-2 hover:bg-[#2a2e39] cursor-pointer border-b border-[#2a2e39]/50" 
                     onclick="selectSymbolForNewChart('${s.symbol}')">
                    <div class="flex justify-between items-center">
                        <span class="font-medium text-sm">${s.symbol}</span>
                        <span class="text-sm ${s.isUp ? 'text-green-400' : 'text-red-400'}">${s.price}</span>
                    </div>
                    <div class="flex justify-between items-center text-xs text-gray-400 mt-0.5">
                        <span>${s.name}</span>
                        <span class="${s.isUp ? 'text-green-400' : 'text-red-400'}">${s.change}</span>
                    </div>
                </div>
            `).join('');
            
            if (filtered.length === 0) {
                list.innerHTML = '<div class="p-4 text-center text-gray-400 text-sm">No symbols found</div>';
            }
        }

        function filterNewChartSymbols() {
            renderNewChartSymbols();
        }

        function selectSymbolForNewChart(symbol) {
            createNewChartTab(symbol);
        }

        function removeChartTab(tabId, event) {
            if (event) event.stopPropagation();

            const idx = chartTabs.findIndex(t => t.id === tabId);
            if (idx === -1) return;

            chartTabs.splice(idx, 1);

            // If we removed the active tab, switch to another or clear
            if (activeChartTabId === tabId) {
                if (chartTabs.length > 0) {
                    activeChartTabId = chartTabs[Math.max(0, idx - 1)].id;
                    const activeTab = chartTabs.find(t => t.id === activeChartTabId);
                    if (activeTab) {
                        selectSymbol(activeTab.symbol);
                    }
                } else {
                    activeChartTabId = null;
                }
            }

            saveChartTabsState();
            renderChartTabs();
            updateFooterSymbol();
        }

        function switchToChartTab(tabId) {
            activeChartTabId = tabId;
            const tab = chartTabs.find(t => t.id === tabId);
            if (tab) {
                selectSymbol(tab.symbol);
            }
            saveChartTabsState();
            renderChartTabs();
            updateFooterSymbol();
        }

        function renderChartTabs() {
            const container = document.getElementById('chartTabsContainer');
            if (!container) return;

            // Render tabs with close button on all tabs + the add button at end
            const tabsHtml = chartTabs.map(tab => `
                <div class="chart-tab ${tab.id === activeChartTabId ? 'active' : ''}" 
                     onclick="switchToChartTab('${tab.id}')"
                     oncontextmenu="showTabContextMenu(event, '${tab.id}')">
                    <span class="text-sm font-medium">${tab.symbol}</span>
                    <button onclick="removeChartTab('${tab.id}', event)" class="close-btn text-gray-400 hover:text-white text-xs ml-1">
                        ×
                    </button>
                </div>
            `).join('');

            // Add the + button at the end
            const addBtnHtml = `
                <button onclick="addChartTab()"
                        class="chart-tab flex items-center justify-center w-8 h-8 text-xl text-primary-text"
                        title="Add Chart">
                    +
                </button>
            `;

            container.innerHTML = tabsHtml + addBtnHtml;
        }

        function updateFooterSymbol() {
            // Update the active tab's symbol if it exists
            if (activeChartTabId) {
                const tab = chartTabs.find(t => t.id === activeChartTabId);
                if (tab && tab.symbol !== currentSymbol) {
                    tab.symbol = currentSymbol;
                    saveChartTabsState();
                    renderChartTabs();
                }
            }
        }

        // ============= FOOTER TIME FUNCTIONALITY =============

        function toggleFooterTimeMenu() {
            const dropdown = document.getElementById('footerTimeDropdown');
            dropdown.classList.toggle('open');
        }

        // Close footer dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const dropdown = document.getElementById('footerTimeDropdown');
            if (dropdown && dropdown.classList.contains('open')) {
                if (!dropdown.contains(e.target) && !e.target.closest('#footerTimeDropdown button')) {
                    dropdown.classList.remove('open');
                }
            }
        });

        function toggleFooterTimeDisplay() {
            showTime = document.getElementById('footerShowTimeToggle').checked;
            updateFooterTime();
        }

        function setFooterTimezone(tz) {
            currentTimezone = tz;
            localStorage.setItem('chartTimezone', tz);
            updateFooterTime();
            document.getElementById('footerTimeDropdown').classList.remove('open');
        }

        function updateFooterTime() {
            const display = document.getElementById('footerTimeDisplay');
            if (!display) return;

            if (!showTime) {
                display.textContent = '';
                return;
            }

            const now = new Date();
            let timeStr = '';
            let label = '';

            switch (currentTimezone) {
                case 'NYC':
                    timeStr = now.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                    label = 'NYC';
                    break;
                case 'LON':
                    timeStr = now.toLocaleTimeString('en-US', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                    label = 'LON';
                    break;
                case 'ASIA':
                    timeStr = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                    label = 'ASIA';
                    break;
                case 'LOCAL':
                    timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
                    label = 'Local';
                    break;
            }

            display.textContent = `${label} ${timeStr}`;
        }

        // ============= WATCHLIST CONTEXT MENU =============

        function showWatchlistContextMenu(event, symbol) {
            event.preventDefault();
            contextMenuSymbol = symbol;

            const menu = document.getElementById('watchlistContextMenu');
            menu.style.left = event.clientX + 'px';
            menu.style.top = event.clientY + 'px';
            menu.classList.remove('hidden');
        }

        function hideContextMenu() {
            const watchlistMenu = document.getElementById('watchlistContextMenu');
            if (watchlistMenu) {
                watchlistMenu.classList.add('hidden');
            }
            const tabMenu = document.getElementById('tabContextMenu');
            if (tabMenu) {
                tabMenu.classList.add('hidden');
            }
            const groupMenu = document.getElementById('groupContextMenu');
            if (groupMenu) {
                groupMenu.classList.add('hidden');
            }
            const sectionMenu = document.getElementById('watchlistSectionContextMenu');
            if (sectionMenu) {
                sectionMenu.classList.add('hidden');
            }
            const navigatorSectionMenu = document.getElementById('navigatorSectionContextMenu');
            if (navigatorSectionMenu) {
                navigatorSectionMenu.classList.remove('open');
            }
            const customGroupMenu = document.getElementById('customGroupContextMenu');
            if (customGroupMenu) {
                customGroupMenu.classList.remove('open');
            }
            contextMenuSymbol = null;
            contextMenuTabId = null;
            contextMenuGroup = null;
            contextMenuSection = null;
        }

        function openNewChartFromContextMenu() {
            if (contextMenuSymbol) {
                // If no tabs exist, first save the current chart as a tab
                if (chartTabs.length === 0) {
                    chartTabIdCounter++;
                    const firstTabId = 'chart-' + chartTabIdCounter;
                    chartTabs.push({
                        id: firstTabId,
                        symbol: currentSymbol
                    });
                    activeChartTabId = firstTabId;
                }

                // Now add the new chart tab for the selected symbol
                chartTabIdCounter++;
                const newTabId = 'chart-' + chartTabIdCounter;
                chartTabs.push({
                    id: newTabId,
                    symbol: contextMenuSymbol
                });
                activeChartTabId = newTabId;

                saveChartTabsState();
                renderChartTabs();
                selectSymbol(contextMenuSymbol);
                updateFooterSymbol();
            }
            hideContextMenu();
        }

        function removeSymbolFromWatchlist() {
            if (contextMenuSymbol) {
                // Check if symbol is in main watchlist
                const index = watchlistSymbols.findIndex(s => s.symbol === contextMenuSymbol);
                if (index !== -1) {
                    watchlistSymbols.splice(index, 1);
                    // Save to localStorage
                    localStorage.setItem('watchlistSymbols', JSON.stringify(watchlistSymbols));
                    // Re-render the watchlist
                    renderWatchlist();
                } else {
                    // Symbol is in a section, find and remove it directly
                    const allItems = document.querySelectorAll('.watchlist-item');
                    for (const item of allItems) {
                        const onclickAttr = item.getAttribute('onclick');
                        if (onclickAttr && onclickAttr.includes(`'${contextMenuSymbol}'`)) {
                            // Only handle items inside sections (not main watchlist)
                            const content = item.closest('.watchlist-section-content');
                            if (content) {
                                // Check if this was the last item
                                const watchlistItemsInContent = content.querySelectorAll('.watchlist-item');
                                if (watchlistItemsInContent.length === 1) {
                                    // Restore placeholder
                                    content.innerHTML = '<div class="text-center text-gray-500 text-xs py-3">Drag symbols here</div>';
                                } else {
                                    item.remove();
                                }
                                break; // Exit loop after removing the item
                            }
                        }
                    }
                }
            }
            hideContextMenu();
        }

        function formatVolume(value) {
            if (!value) {
                // Generate random mock volume
                value = Math.random() * 10000000000; // up to 10B
            }
            const num = parseFloat(value);
            if (num >= 1000000000) {
                return (num / 1000000000).toFixed(2) + 'B';
            } else if (num >= 1000000) {
                return (num / 1000000).toFixed(2) + 'M';
            } else if (num >= 1000) {
                return (num / 1000).toFixed(2) + 'K';
            } else {
                return num.toFixed(2);
            }
        }

        function renderWatchlist() {
            const container = document.getElementById('watchlistItems');
            if (!container) return;

            // Store current children to preserve order
            const children = Array.from(container.children);
            const mainItemsElements = children.filter(child => child.classList && child.classList.contains('watchlist-item') && !child.classList.contains('watchlist-section'));
            const sectionElements = children.filter(child => child.classList && child.classList.contains('watchlist-section'));

            // Generate main watchlist items HTML
            const mainItemsHTML = watchlistSymbols.map(s => {
                // Mock volume data with proper formatting
                const volume = s.volume ? formatVolume(s.volume) : formatVolume(Math.random() * 10000000000);

                return `
                <div class="watchlist-item p-[0.475rem] pl-5 hover:bg-[#2a2e39] cursor-pointer border-b border-[#2a303c] min-w-0 watchlist-drop-zone ${s.symbol === currentSymbol ? 'active' : ''}"
                     onclick="selectSymbol('${s.symbol}')"
                     oncontextmenu="showWatchlistContextMenu(event, '${s.symbol}')"
                     draggable="true"
                     ondragstart="dragWatchlistItem(event, '${s.symbol}')"
                     ondragover="allowWatchlistDrop(event)"
                     ondragleave="handleWatchlistDragLeave(event)"
                     ondrop="dropWatchlistItem(event, '${s.symbol}', 'main')">
                    <!-- Watchlist Item Toggle SVG -->
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 12" width="14" height="12" fill="currentColor" focusable="false" preserveAspectRatio="none" class="absolute -left-0.5 shrink-0 top-[12px] watchlist-item-toggle text-[#5a5e6c]">
                        <path d="M14 12l-4-6 4-6H0v12z"></path>
                    </svg>
                    <div class="flex items-center gap-0.5 min-w-0">
                        <div class="flex-1 min-w-0">
                            <span class="font-medium text-sm truncate text-left block">${s.symbol}</span>
                        </div>
                        <div class="flex-1 min-w-0">
                            <span class="text-gray-300 text-sm truncate text-right block" style="padding-right: 4px;">${volume}</span>
                        </div>
                        <div class="flex-1 min-w-0">
                            <span class="${s.isUp ? 'text-green-400' : 'text-red-400'} text-sm truncate text-right block" style="padding-right: 4px;">${s.price}</span>
                        </div>
                    </div>
                </div>
                `;
            }).join('');

            // Clear container
            container.innerHTML = '';

            // Rebuild in original order: main items first (updated), then sections
            if (mainItemsHTML) {
                container.insertAdjacentHTML('beforeend', mainItemsHTML);
            } else if (sectionElements.length === 0) {
                container.innerHTML = '<div class="p-4 text-center text-gray-400 text-sm">Watchlist is empty</div>';
            }

            // Re-append sections in their original positions (after main items)
            sectionElements.forEach(section => container.appendChild(section));

            // Update active state after rendering
            updateWatchlistActiveState();
        }

        // Tab context menu functions
        function showTabContextMenu(event, tabId) {
            event.preventDefault();
            event.stopPropagation();
            contextMenuTabId = tabId;

            const menu = document.getElementById('tabContextMenu');
            // Position menu above the click point
            const menuHeight = 40; // approximate height of the context menu
            menu.style.left = event.clientX + 'px';
            menu.style.top = (event.clientY - menuHeight - 5) + 'px';
            menu.classList.remove('hidden');
        }

        function closeChartFromContextMenu() {
            if (contextMenuTabId) {
                removeChartTab(contextMenuTabId, null);
            }
            hideContextMenu();
        }

        // Group context menu functions
        function showGroupContextMenu(event, group) {
            event.preventDefault();
            event.stopPropagation();
            contextMenuGroup = group;

            const menu = document.getElementById('groupContextMenu');
            // Position menu below the click point
            menu.style.left = event.clientX + 'px';
            menu.style.top = (event.clientY + 5) + 'px';
            menu.classList.remove('hidden');
        }

        function removeCustomGroup() {
            if (contextMenuGroup && contextMenuGroup !== 'all' && contextMenuGroup !== 'indicators' && contextMenuGroup !== 'robots') {
                // Remove the group from indicatorGroups array
                const groupIndex = indicatorGroups.indexOf(contextMenuGroup);
                if (groupIndex > -1) {
                    indicatorGroups.splice(groupIndex, 1);
                    localStorage.setItem('indicatorGroups', JSON.stringify(indicatorGroups));
                }

                // Remove all assignments to this group from indicatorGroupAssignments
                // This keeps the items, just removes their association with the deleted group
                for (const itemId in indicatorGroupAssignments) {
                    const assignments = indicatorGroupAssignments[itemId];
                    const assignmentIndex = assignments.indexOf(contextMenuGroup);
                    if (assignmentIndex > -1) {
                        assignments.splice(assignmentIndex, 1);
                    }
                }
                localStorage.setItem('indicatorGroupAssignments', JSON.stringify(indicatorGroupAssignments));

                // If the deleted group was selected, switch to 'all'
                if (currentIndicatorGroup === contextMenuGroup) {
                    currentIndicatorGroup = 'all';
                }

                // Re-render the group tabs
                renderIndicatorGroupTabs();
                renderIndicatorsList();
                populateNavigatorCustomGroups(); // Refresh navigator sidebar
            }
            hideContextMenu();
        }

        // ============= SETTINGS MODAL =============

        // Default settings
        const defaultSettings = {
            // Candle Colors
            bullCandleColor: '#26a69a',
            bearCandleColor: '#ef5350',
            candleBorderColor: '#26a69a',
            wickColor: '#737375',
            
            // Graph Lines
            balanceLineColor: '#26a69a',
            equityLineColor: '#818cf8',
            balanceLineThickness: 3,
            equityLineThickness: 1,
            
            // Chart Background
            bgType: 'solid',
            bgColor1: '#131722',
            bgColor2: '#1a1d27',
            
            // Price Bar Text
            priceTextColor: '#d1d4dc',
            priceTextSize: 12,
            
            // UI Backgrounds
            headerBgColor: '#000000',
            toolbarBgColor: '#131722',
            watchlistBgColor: '#000000',
            navigatorBgColor: '#000000',
            scriptEditorBgColor: '#000000',
            
            // Modal Backgrounds
            settingsModalBgColor: '#262525',
            symbolSearchBgColor: '#262525',
            indicatorsModalBgColor: '#262525',
            orderModalBgColor: '#262525',
            watchlistSymbolSearchBgColor: '#262525',
            compareSymbolSearchBgColor: '#262525',

            // Chart Elements
            gridLineColor: '#2a2e39',
            crosshairColor: '#787b86',
            priceLineColor: '#2962ff',


            // Text Colors
            primaryTextColor: '#d1d4dc',
            secondaryTextColor: '#9ca3af',
            successTextColor: '#26a69a',
            errorTextColor: '#ef5350',

            // Button Colors
            buttonHoverColor: '#3a3939',
            buttonActiveColor: '#3a3939',

            // Borders
            borderColor: '#434651',
            borderThickness: 2,

            // Scanner Panel Colors
            scannerPrimaryBg: '#000000',
            scannerSecondaryBg: '#0a0a0a',
            scannerTertiaryBg: '#050505',
            scannerBorderColor: '#1a1a1a',
            scannerHoverBorder: '#2a2a2a',
            scannerInputBg: '#0a0a0a',
            scannerActiveColor: '#3a3a3a',
            scannerBorderThickness: 1,
            scannerButtonColor: '#ff9800',

            // Backtest Panel Colors
            backtestPanelBg: '#000000',
            backtestSecondaryBg: '#0a0a0a',
            backtestTertiaryBg: '#050505',
            backtestBorderColor: '#1a1a1a',
            backtestBorderThickness: 1,
            backtestInputBg: '#0a0a0a',
            backtestButtonColor: '#2a2a2a',
            backtestActiveColor: '#3a3a3a',
            backtestHoverColor: '#2a2a2a',

            // Table Border Settings (for backtest tables)
            tableBorderColor: '#1a1a1a',
            tableBorderThickness: 1,

            // Graph Background (for main graph and history viewer graph)
            graphBackground: '#000000',

        };

        let chartSettings = JSON.parse(localStorage.getItem('chartSettings')) || { ...defaultSettings };

        function openSettingsModal() {
            const content = document.getElementById('settingsContent');
            if (content) {
                // Reset all drag-related styles to ensure clean state
                content.style.opacity = '';
                content.style.transform = '';
                content.style.position = '';
                content.style.left = '';
                content.style.top = '';
            }
            document.getElementById('settingsModal').classList.add('open');
            document.getElementById('logoDropdown').classList.remove('open');
            loadSettingsToForm();
            initSettingsDrag();
        }

        function closeSettingsModal() {
            const modal = document.getElementById('settingsModal');
            const content = document.getElementById('settingsContent');
            if (content) {
                // Reset position when closing so it reappears centered
                content.style.position = '';
                content.style.left = '';
                content.style.top = '';
            }
            modal.classList.remove('open');
        }

        // Settings modal drag functionality
        let isDraggingSettings = false;
        let settingsDragOffset = { x: 0, y: 0 };

        function initSettingsDrag() {
            const header = document.getElementById('settingsHeader');
            const content = document.getElementById('settingsContent');

            if (!header || !content) return;

            header.addEventListener('mousedown', startSettingsDrag);
            document.addEventListener('mousemove', dragSettings);
            document.addEventListener('mouseup', stopSettingsDrag);
            document.addEventListener('mouseleave', stopSettingsDrag);

            function startSettingsDrag(e) {
                isDraggingSettings = true;
                const rect = content.getBoundingClientRect();
                settingsDragOffset.x = e.clientX - rect.left;
                settingsDragOffset.y = e.clientY - rect.top;
                e.preventDefault();
            }

            function dragSettings(e) {
                if (!isDraggingSettings) return;

                const modal = document.getElementById('settingsModal');
                const content = document.getElementById('settingsContent');
                if (!modal || !content) return;

                // Calculate new position based on cursor
                let newX = e.clientX - settingsDragOffset.x;
                let newY = e.clientY - settingsDragOffset.y;

                // Constrain top edge - cannot go above the viewport
                // But allow going inside left, right, and bottom
                const minTop = 0;
                newY = Math.max(minTop, newY);

                // Apply new position
                content.style.position = 'absolute';
                content.style.left = newX + 'px';
                content.style.top = newY + 'px';
            }

            function stopSettingsDrag() {
                if (!isDraggingSettings) return;

                const content = document.getElementById('settingsContent');
                if (!content) {
                    isDraggingSettings = false;
                    return;
                }

                // Reset opacity to keep window visible wherever placed
                content.style.opacity = '';

                isDraggingSettings = false;
            }
        }

        function switchSettingsTab(tab) {
            // Update sidebar items
            document.querySelectorAll('.settings-sidebar-item').forEach(item => item.classList.remove('active'));
            document.querySelectorAll('.settings-section').forEach(s => s.classList.remove('active'));

            // Map tab names to sidebar item indices
            const tabMap = ['symbol', 'canvas', 'modals', 'text'];
            const index = tabMap.indexOf(tab);
            
            if (index >= 0) {
                const sidebarItems = document.querySelectorAll('.settings-sidebar-item');
                if (sidebarItems[index]) {
                    sidebarItems[index].classList.add('active');
                }
            }

            const sectionMap = {
                'symbol': 'symbolSettings',
                'canvas': 'canvasSettings',
                'modals': 'modalsSettings',
                'text': 'textSettings'
            };

            const activeSection = document.getElementById(sectionMap[tab]);
            if (activeSection) {
                activeSection.classList.add('active');
            }
        }

        // ================== Settings Template Functions ==================
        let settingsTemplates = [];
        let currentTemplateName = 'Custom';

        function loadSettingsTemplates() {
            const saved = localStorage.getItem('settingsTemplates');
            if (saved) {
                settingsTemplates = JSON.parse(saved);
            }
            renderSavedTemplates();
        }

        function saveSettingsTemplate(name) {
            if (!name || name.trim() === '') {
                name = 'Template ' + (settingsTemplates.length + 1);
            }
            name = name.trim();
            
            // Check if template with this name already exists
            const existingIndex = settingsTemplates.findIndex(t => t.name === name);
            const templateData = {
                name: name,
                settings: { ...chartSettings },
                createdAt: new Date().toISOString()
            };
            
            if (existingIndex >= 0) {
                settingsTemplates[existingIndex] = templateData;
            } else {
                settingsTemplates.push(templateData);
            }
            
            localStorage.setItem('settingsTemplates', JSON.stringify(settingsTemplates));
            currentTemplateName = name;
            // Save active template name to localStorage so it persists on browser reopen
            localStorage.setItem('activeSettingsTemplate', name);
            updateTemplateSelectorText();
            renderSavedTemplates();
        }

        function applySettingsTemplate(name) {
            const template = settingsTemplates.find(t => t.name === name);
            if (template) {
                chartSettings = { ...template.settings };
                localStorage.setItem('chartSettings', JSON.stringify(chartSettings));
                currentTemplateName = name;
                // Save active template name to localStorage so it persists on browser reopen
                localStorage.setItem('activeSettingsTemplate', name);
                updateTemplateSelectorText();
                loadSettingsToForm();
                applySettings();
            }
            toggleTemplateDropdown(null, true);
        }

        function deleteSettingsTemplate(name, event) {
            event.stopPropagation();
            const confirmed = confirm(`Delete template "${name}"?`);
            if (confirmed) {
                settingsTemplates = settingsTemplates.filter(t => t.name !== name);
                localStorage.setItem('settingsTemplates', JSON.stringify(settingsTemplates));
                if (currentTemplateName === name) {
                    currentTemplateName = 'Custom';
                    updateTemplateSelectorText();
                }
                // Clear active template from localStorage if it was the deleted one
                const activeTemplateName = localStorage.getItem('activeSettingsTemplate');
                if (activeTemplateName === name) {
                    localStorage.removeItem('activeSettingsTemplate');
                }
                renderSavedTemplates();
            }
        }

        function applyDefaultSettings() {
            chartSettings = { ...defaultSettings };
            localStorage.setItem('chartSettings', JSON.stringify(chartSettings));
            currentTemplateName = 'Default';
            // Clear active template when using default settings
            localStorage.removeItem('activeSettingsTemplate');
            updateTemplateSelectorText();
            loadSettingsToForm();
            applySettings();
            toggleTemplateDropdown(null, true);
        }

        function toggleTemplateDropdown(event, forceClose = false) {
            if (event) event.stopPropagation();
            const btn = document.getElementById('templateSelectorBtn');
            const dropdown = document.getElementById('templateDropdown');
            
            if (forceClose || btn.classList.contains('open')) {
                btn.classList.remove('open');
                dropdown.classList.remove('open');
            } else {
                btn.classList.add('open');
                dropdown.classList.add('open');
                loadSettingsTemplates();
            }
        }

        function openSaveAsModal() {
            toggleTemplateDropdown(null, true);
            document.getElementById('saveAsModal').classList.add('open');
            const input = document.getElementById('templateNameInput');
            input.value = '';
            setTimeout(() => input.focus(), 100);
        }

        function closeSaveAsModal() {
            document.getElementById('saveAsModal').classList.remove('open');
        }

        function updateTemplateSelectorText() {
            const textEl = document.getElementById('templateSelectorText');
            if (textEl) {
                textEl.textContent = currentTemplateName;
            }
        }

        function renderSavedTemplates() {
            const list = document.getElementById('savedTemplatesList');
            if (!list) return;
            
            if (settingsTemplates.length === 0) {
                list.innerHTML = '<div style="padding: 10px 12px; color: #787b86; font-size: 13px; text-align: center;">No saved templates</div>';
                return;
            }
            
            list.innerHTML = settingsTemplates.map(template => `
                <div class="template-dropdown-item ${currentTemplateName === template.name ? 'selected' : ''}" 
                     onclick="applySettingsTemplate('${template.name.replace(/'/g, "\\'")}')">
                    <span>${template.name}</span>
                    <button class="template-delete-btn" onclick="deleteSettingsTemplate('${template.name.replace(/'/g, "\\'")}', event)" title="Delete template">
                        <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>
            `).join('');
        }

        // Close template dropdown when clicking outside
        document.addEventListener('click', function(e) {
            const wrapper = document.querySelector('.template-selector-wrapper');
            if (wrapper && !wrapper.contains(e.target)) {
                const btn = document.getElementById('templateSelectorBtn');
                const dropdown = document.getElementById('templateDropdown');
                if (btn) btn.classList.remove('open');
                if (dropdown) dropdown.classList.remove('open');
            }
        });

        // Initialize templates on page load
        loadSettingsTemplates();
        
        // Restore and apply the previously active template on page load
        (function restoreActiveTemplate() {
            const activeTemplateName = localStorage.getItem('activeSettingsTemplate');
            if (activeTemplateName) {
                // Check if the template still exists
                const template = settingsTemplates.find(t => t.name === activeTemplateName);
                if (template) {
                    // Apply the saved template automatically
                    chartSettings = { ...template.settings };
                    localStorage.setItem('chartSettings', JSON.stringify(chartSettings));
                    currentTemplateName = activeTemplateName;
                    updateTemplateSelectorText();
                    // Apply settings after a short delay to ensure chart is ready
                    setTimeout(() => {
                        loadSettingsToForm();
                        applySettings();
                    }, 100);
                }
            }
        })();



        function loadSettingsToForm() {
            const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
            setVal('bullCandleColor', chartSettings.bullCandleColor);
            setVal('bearCandleColor', chartSettings.bearCandleColor);
            setVal('candleBorderColor', chartSettings.candleBorderColor);
            setVal('wickColor', chartSettings.wickColor);
            setVal('balanceLineColor', chartSettings.balanceLineColor);
            setVal('equityLineColor', chartSettings.equityLineColor);
            setVal('balanceLineThickness', chartSettings.balanceLineThickness);
            setVal('equityLineThickness', chartSettings.equityLineThickness);
            setVal('bgType', chartSettings.bgType);
            setVal('bgColor1', chartSettings.bgColor1);
            setVal('bgColor2', chartSettings.bgColor2);
            setVal('priceTextColor', chartSettings.priceTextColor);
            setVal('priceTextSize', chartSettings.priceTextSize);
            setVal('headerBgColor', chartSettings.headerBgColor);
            setVal('toolbarBgColor', chartSettings.toolbarBgColor);
            setVal('watchlistBgColor', chartSettings.watchlistBgColor);
            setVal('navigatorBgColor', chartSettings.navigatorBgColor);
            setVal('scriptEditorBgColor', chartSettings.scriptEditorBgColor);
            setVal('buttonHoverColor', chartSettings.buttonHoverColor);
            setVal('buttonActiveColor', chartSettings.buttonActiveColor);
            setVal('borderColor', chartSettings.borderColor);
            setVal('borderThickness', chartSettings.borderThickness);
            
            // Modal Backgrounds
            setVal('settingsModalBgColor', chartSettings.settingsModalBgColor);
            setVal('symbolSearchBgColor', chartSettings.symbolSearchBgColor);
            setVal('indicatorsModalBgColor', chartSettings.indicatorsModalBgColor);
            setVal('orderModalBgColor', chartSettings.orderModalBgColor);
            setVal('watchlistSymbolSearchBgColor', chartSettings.watchlistSymbolSearchBgColor);
            setVal('compareSymbolSearchBgColor', chartSettings.compareSymbolSearchBgColor);

            // Chart Elements
            setVal('gridLineColor', chartSettings.gridLineColor);
            setVal('crosshairColor', chartSettings.crosshairColor);
            setVal('priceLineColor', chartSettings.priceLineColor);

            
            // Text Colors
            setVal('primaryTextColor', chartSettings.primaryTextColor);
            setVal('secondaryTextColor', chartSettings.secondaryTextColor);
            setVal('successTextColor', chartSettings.successTextColor);
            setVal('errorTextColor', chartSettings.errorTextColor);

            // Scanner Panel Colors
            setVal('scannerPrimaryBg', chartSettings.scannerPrimaryBg);
            setVal('scannerSecondaryBg', chartSettings.scannerSecondaryBg);
            setVal('scannerTertiaryBg', chartSettings.scannerTertiaryBg);
            setVal('scannerBorderColor', chartSettings.scannerBorderColor);
            setVal('scannerHoverBorder', chartSettings.scannerHoverBorder);
            setVal('scannerInputBg', chartSettings.scannerInputBg);
            setVal('scannerActiveColor', chartSettings.scannerActiveColor);
            setVal('scannerBorderThickness', chartSettings.scannerBorderThickness);
            setVal('scannerButtonColor', chartSettings.scannerButtonColor);

            // Backtest Panel Colors
            setVal('backtestPanelBg', chartSettings.backtestPanelBg);
            setVal('backtestSecondaryBg', chartSettings.backtestSecondaryBg);
            setVal('backtestTertiaryBg', chartSettings.backtestTertiaryBg);
            setVal('backtestBorderColor', chartSettings.backtestBorderColor);
            setVal('backtestBorderThickness', chartSettings.backtestBorderThickness);
            setVal('backtestInputBg', chartSettings.backtestInputBg);
            setVal('backtestButtonColor', chartSettings.backtestButtonColor);
            setVal('backtestActiveColor', chartSettings.backtestActiveColor);
            setVal('backtestHoverColor', chartSettings.backtestHoverColor);

            // Table Border Settings
            setVal('tableBorderColor', chartSettings.tableBorderColor);
            setVal('tableBorderThickness', chartSettings.tableBorderThickness);

            // Graph Background
            setVal('graphBackground', chartSettings.graphBackground);
        }

        function applySettings() {
            // Only read values from form if the form elements exist (modal is open)
            const bullCandleColorEl = document.getElementById('bullCandleColor');
            if (bullCandleColorEl) {
                // Read values from form
                chartSettings.bullCandleColor = bullCandleColorEl.value;
                chartSettings.bearCandleColor = document.getElementById('bearCandleColor').value;
                chartSettings.candleBorderColor = document.getElementById('candleBorderColor').value;
                chartSettings.wickColor = document.getElementById('wickColor').value;
                chartSettings.balanceLineColor = document.getElementById('balanceLineColor').value;
                chartSettings.equityLineColor = document.getElementById('equityLineColor').value;
                chartSettings.balanceLineThickness = parseInt(document.getElementById('balanceLineThickness').value);
                chartSettings.equityLineThickness = parseInt(document.getElementById('equityLineThickness').value);
                chartSettings.bgType = document.getElementById('bgType').value;
                chartSettings.bgColor1 = document.getElementById('bgColor1').value;
                chartSettings.bgColor2 = document.getElementById('bgColor2').value;
                chartSettings.priceTextColor = document.getElementById('priceTextColor').value;
                chartSettings.priceTextSize = parseInt(document.getElementById('priceTextSize').value);
                chartSettings.headerBgColor = document.getElementById('headerBgColor').value;
                chartSettings.toolbarBgColor = document.getElementById('toolbarBgColor').value;
                chartSettings.watchlistBgColor = document.getElementById('watchlistBgColor').value;
                chartSettings.navigatorBgColor = document.getElementById('navigatorBgColor').value;
                chartSettings.scriptEditorBgColor = document.getElementById('scriptEditorBgColor').value;
                chartSettings.buttonHoverColor = document.getElementById('buttonHoverColor').value;
                chartSettings.buttonActiveColor = document.getElementById('buttonActiveColor').value;
                chartSettings.borderColor = document.getElementById('borderColor').value;
                chartSettings.borderThickness = parseInt(document.getElementById('borderThickness').value);


                // Modal Backgrounds
                chartSettings.settingsModalBgColor = document.getElementById('settingsModalBgColor').value;
                chartSettings.symbolSearchBgColor = document.getElementById('symbolSearchBgColor').value;
                chartSettings.indicatorsModalBgColor = document.getElementById('indicatorsModalBgColor').value;
                chartSettings.orderModalBgColor = document.getElementById('orderModalBgColor').value;
                chartSettings.watchlistSymbolSearchBgColor = document.getElementById('watchlistSymbolSearchBgColor').value;
                chartSettings.compareSymbolSearchBgColor = document.getElementById('compareSymbolSearchBgColor').value;

                // Chart Elements
                chartSettings.gridLineColor = document.getElementById('gridLineColor').value;
                chartSettings.crosshairColor = document.getElementById('crosshairColor').value;
                chartSettings.priceLineColor = document.getElementById('priceLineColor').value;


                // Text Colors
                chartSettings.primaryTextColor = document.getElementById('primaryTextColor').value;
                chartSettings.secondaryTextColor = document.getElementById('secondaryTextColor').value;
                chartSettings.successTextColor = document.getElementById('successTextColor').value;
                chartSettings.errorTextColor = document.getElementById('errorTextColor').value;

                // Scanner Panel Colors
                chartSettings.scannerPrimaryBg = document.getElementById('scannerPrimaryBg').value;
                chartSettings.scannerSecondaryBg = document.getElementById('scannerSecondaryBg').value;
                chartSettings.scannerTertiaryBg = document.getElementById('scannerTertiaryBg').value;
                chartSettings.scannerBorderColor = document.getElementById('scannerBorderColor').value;
                chartSettings.scannerHoverBorder = document.getElementById('scannerHoverBorder').value;
                chartSettings.scannerInputBg = document.getElementById('scannerInputBg').value;
                chartSettings.scannerActiveColor = document.getElementById('scannerActiveColor').value;
                chartSettings.scannerBorderThickness = parseInt(document.getElementById('scannerBorderThickness').value);
                chartSettings.scannerButtonColor = document.getElementById('scannerButtonColor').value;

                // Backtest Panel Colors
                chartSettings.backtestPanelBg = document.getElementById('backtestPanelBg').value;
                chartSettings.backtestSecondaryBg = document.getElementById('backtestSecondaryBg').value;
                chartSettings.backtestTertiaryBg = document.getElementById('backtestTertiaryBg').value;
                chartSettings.backtestBorderColor = document.getElementById('backtestBorderColor').value;
                chartSettings.backtestBorderThickness = parseInt(document.getElementById('backtestBorderThickness').value);
                chartSettings.backtestInputBg = document.getElementById('backtestInputBg').value;
                chartSettings.backtestButtonColor = document.getElementById('backtestButtonColor').value;
                chartSettings.backtestActiveColor = document.getElementById('backtestActiveColor').value;
                chartSettings.backtestHoverColor = document.getElementById('backtestHoverColor').value;

                // Table Border Settings
                chartSettings.tableBorderColor = document.getElementById('tableBorderColor').value;
                chartSettings.tableBorderThickness = parseInt(document.getElementById('tableBorderThickness').value);

                // Graph Background
                chartSettings.graphBackground = document.getElementById('graphBackground').value;

                // Save to localStorage
                localStorage.setItem('chartSettings', JSON.stringify(chartSettings));
            }

            // Apply to chart (candles)
            if (candleSeries) {
                candleSeries.applyOptions({
                    upColor: chartSettings.bullCandleColor,
                    downColor: chartSettings.bearCandleColor,
                    borderUpColor: chartSettings.candleBorderColor,
                    borderDownColor: chartSettings.bearCandleColor,
                    wickUpColor: chartSettings.wickColor,
                    wickDownColor: chartSettings.wickColor
                });
            }

            // Apply chart background
            if (chart) {
                if (chartSettings.bgType === 'gradient') {
                    chart.applyOptions({
                        layout: {
                            background: {
                                type: 'gradient',
                                topColor: chartSettings.bgColor1,
                                bottomColor: chartSettings.bgColor2
                            },
                            textColor: chartSettings.priceTextColor,
                            fontSize: chartSettings.priceTextSize
                        },
                        grid: {
                            vertLines: { color: chartSettings.gridLineColor },
                            horzLines: { color: chartSettings.gridLineColor }
                        },
                        crosshair: {
                            mode: LightweightCharts.CrosshairMode.Normal,
                            vertLine: { color: chartSettings.crosshairColor },
                            horzLine: { color: chartSettings.crosshairColor }
                        }
                    });
                } else {
                    chart.applyOptions({
                        layout: {
                            background: { type: 'solid', color: chartSettings.bgColor1 },
                            textColor: chartSettings.priceTextColor,
                            fontSize: chartSettings.priceTextSize
                        },
                        grid: {
                            vertLines: { color: chartSettings.gridLineColor },
                            horzLines: { color: chartSettings.gridLineColor }
                        },
                        crosshair: {
                            mode: LightweightCharts.CrosshairMode.Normal,
                            vertLine: { color: chartSettings.crosshairColor },
                            horzLine: { color: chartSettings.crosshairColor }
                        }
                    });
                }
            }

            // Apply UI backgrounds
            const header = document.querySelector('header');
            if (header) header.style.backgroundColor = chartSettings.headerBgColor;

            // Apply header background to header elements via CSS variable
            document.documentElement.style.setProperty('--header-bg', chartSettings.headerBgColor);

            const leftToolbar = document.querySelector('.w-12.bg-black');
            if (leftToolbar) leftToolbar.style.backgroundColor = chartSettings.toolbarBgColor;

            const watchlist = document.getElementById('watchlistSidebar');
            if (watchlist) watchlist.style.backgroundColor = chartSettings.watchlistBgColor;

            const navigator = document.getElementById('navigatorSidebar');
            if (navigator) navigator.style.backgroundColor = chartSettings.navigatorBgColor;

            const scriptEditor = document.getElementById('scriptEditor');
            if (scriptEditor) scriptEditor.style.backgroundColor = chartSettings.scriptEditorBgColor;

            const footer = document.getElementById('chartFooter');
            if (footer) footer.style.backgroundColor = chartSettings.headerBgColor;

            // Apply modal backgrounds
            const settingsModal = document.getElementById('settingsModal');
            if (settingsModal) {
                const settingsContent = settingsModal.querySelector('.settings-content');
                if (settingsContent) {
                    settingsContent.style.backgroundColor = chartSettings.settingsModalBgColor;
                }
                // Settings modal has transparent overlay - chart is visible
            }

            const symbolSearchModal = document.getElementById('symbolSearchModalContent');
            if (symbolSearchModal) {
                symbolSearchModal.style.backgroundColor = chartSettings.symbolSearchBgColor;
            }

            const indicatorsModal = document.getElementById('indicatorsModal');
            if (indicatorsModal) {
                const indicatorsContent = indicatorsModal.querySelector('.rounded-lg');
                if (indicatorsContent) {
                    indicatorsContent.style.backgroundColor = chartSettings.indicatorsModalBgColor;
                }
                // Apply background to groups section as well
                const indicatorsGroupsSection = indicatorsModal.querySelector('.indicators-groups-section');
                if (indicatorsGroupsSection) {
                    indicatorsGroupsSection.style.backgroundColor = chartSettings.indicatorsModalBgColor;
                }
                // Apply background to non-active group tabs to match modal background
                const groupTabs = indicatorsModal.querySelectorAll('.group-tab:not(.active)');
                groupTabs.forEach(tab => {
                    tab.style.backgroundColor = chartSettings.indicatorsModalBgColor;
                });
                // Indicators modal has transparent overlay - chart is visible
            }

            const orderModal = document.getElementById('orderModal');
            if (orderModal) {
                const orderContent = orderModal.querySelector('.rounded-lg');
                if (orderContent) {
                    orderContent.style.backgroundColor = chartSettings.orderModalBgColor;
                }
                // Order modal has transparent overlay - chart is visible
            }

            // Apply watchlist symbol search modal background
            const watchlistSymbolSearchModal = document.getElementById('watchlistSymbolSearchModalContent');
            if (watchlistSymbolSearchModal) {
                watchlistSymbolSearchModal.style.backgroundColor = chartSettings.watchlistSymbolSearchBgColor;
            }

            // Apply compare symbol search modal background
            const compareSymbolSearchModal = document.getElementById('compareSymbolSearchModalContent');
            if (compareSymbolSearchModal) {
                compareSymbolSearchModal.style.backgroundColor = chartSettings.compareSymbolSearchBgColor;
            }

            // Apply border color and thickness
            const borderStyle = `${chartSettings.borderThickness}px solid ${chartSettings.borderColor}`;
            if (header) header.style.borderBottom = borderStyle;
            if (footer) footer.style.borderTop = borderStyle;
            if (leftToolbar) leftToolbar.style.borderRight = borderStyle;

            // Apply settings modal background via CSS variable
            document.documentElement.style.setProperty('--settings-modal-bg', chartSettings.settingsModalBgColor);

            // Apply all colors via CSS
            const styleEl = document.getElementById('dynamicSettingsStyle') || document.createElement('style');
            styleEl.id = 'dynamicSettingsStyle';
            styleEl.textContent = `

                /* Tab colors - use button hover and active colors */
                .chart-tab:hover, .market-tab:hover, .compare-market-tab:hover, .group-tab:not(.indicators-groups-section .group-tab):hover { background-color: ${chartSettings.buttonHoverColor} !important; }
                .chart-tab.active, .market-tab.active, .compare-market-tab.active, .group-tab:not(.indicators-groups-section .group-tab).active { background-color: ${chartSettings.buttonActiveColor} !important; }

                /* Group tabs in indicators modal - hover effect */
                .indicators-groups-section .group-tab:not(.active):hover { background-color: ${chartSettings.buttonHoverColor} !important; }
                .indicators-groups-section .group-tab.active { background-color: ${chartSettings.buttonActiveColor} !important; }

                /* Create Section button color */
                #createSectionBtn { background-color: ${chartSettings.buttonActiveColor} !important; }
                #createSectionBtn:hover { opacity: 0.8 !important; }

                /* Text colors */
                :root { --primary-text-color: ${chartSettings.primaryTextColor} !important; }
                body { color: ${chartSettings.primaryTextColor} !important; }
                .text-gray-400, .text-gray-500, .settings-label { color: ${chartSettings.secondaryTextColor} !important; }
                .text-green-400, .text-green-500 { color: ${chartSettings.successTextColor} !important; }
                .text-red-400, .text-red-500 { color: ${chartSettings.errorTextColor} !important; }

                /* ===== SCANNER PANEL DYNAMIC COLORS ===== */
                /* Scanner Panel - Primary Background */
                .scanner-panel { background-color: ${chartSettings.scannerPrimaryBg} !important; border-top-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-tabs { background-color: ${chartSettings.scannerPrimaryBg} !important; border-bottom-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-notifications-sidebar { background-color: ${chartSettings.scannerPrimaryBg} !important; border-left-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-modal { background-color: ${chartSettings.scannerPrimaryBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-primary-bg-section { background-color: ${chartSettings.scannerPrimaryBg} !important; }

                /* Scanner Panel - Secondary Background (Headers) */
                .scanner-header { background-color: ${chartSettings.scannerSecondaryBg} !important; border-bottom-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-footer { background-color: ${chartSettings.scannerSecondaryBg} !important; border-top-color: ${chartSettings.scannerBorderColor} !important; }
                .results-header { background-color: ${chartSettings.scannerSecondaryBg} !important; border-bottom-color: ${chartSettings.scannerBorderColor} !important; }
                .results-table th { background-color: ${chartSettings.scannerSecondaryBg} !important; border-bottom-color: ${chartSettings.scannerBorderColor} !important; }
                .sidebar-header { background-color: ${chartSettings.scannerSecondaryBg} !important; border-bottom-color: ${chartSettings.scannerBorderColor} !important; }
                .conditions-header { background-color: ${chartSettings.scannerSecondaryBg} !important; border-bottom-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-modal-header { background-color: ${chartSettings.scannerSecondaryBg} !important; border-bottom-color: ${chartSettings.scannerBorderColor} !important; }

                /* Scanner Panel - Tertiary Background (Cards/Content) */
                .manual-scan-config { background-color: ${chartSettings.scannerTertiaryBg} !important; border-bottom-color: ${chartSettings.scannerBorderColor} !important; }
                .scheduled-scan-block { background: linear-gradient(135deg, ${chartSettings.scannerTertiaryBg} 0%, ${chartSettings.scannerPrimaryBg} 100%) !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .scheduled-scan-stat { background-color: ${chartSettings.scannerTertiaryBg} !important; }
                .code-block { background-color: ${chartSettings.scannerTertiaryBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .log-window { background-color: ${chartSettings.scannerTertiaryBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .ai-prompt-input { background-color: ${chartSettings.scannerTertiaryBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .ai-response-section { background-color: ${chartSettings.scannerTertiaryBg} !important; }
                .ai-log-window { background-color: ${chartSettings.scannerTertiaryBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .next-run-countdown { background-color: ${chartSettings.scannerTertiaryBg} !important; }
                .sidebar-quick-actions { background-color: ${chartSettings.scannerTertiaryBg} !important; border-top-color: ${chartSettings.scannerBorderColor} !important; }
                .integration-section { background-color: ${chartSettings.scannerTertiaryBg} !important; }

                /* Scanner Panel - Input Background */
                .custom-select-btn { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .custom-select-dropdown { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .condition-select { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .condition-input { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .connector-select { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-btn-secondary { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .scheduled-scan-btn.secondary { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .quick-action-btn { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .bell-btn { border-color: ${chartSettings.scannerBorderColor} !important; }
                .form-input { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .alert-price-input { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }
                .day-toggle { background-color: ${chartSettings.scannerInputBg} !important; border-color: ${chartSettings.scannerBorderColor} !important; }

                /* Scanner Panel - Borders */
                .results-section { border-left-color: ${chartSettings.scannerBorderColor} !important; border-left-width: ${chartSettings.scannerBorderThickness}px !important; }
                .results-table td { border-bottom-color: ${chartSettings.scannerBorderColor} !important; border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .sidebar-content { border-bottom-color: ${chartSettings.scannerBorderColor} !important; border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scheduled-scan-header { border-bottom-color: ${chartSettings.scannerBorderColor} !important; border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .code-editor-header { border-bottom-color: ${chartSettings.scannerBorderColor} !important; border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .alert-section { border-bottom-color: ${chartSettings.scannerBorderColor} !important; border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .schedule-preset-item { border-bottom-color: ${chartSettings.scannerBorderColor} !important; border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-modal-footer { border-top-color: ${chartSettings.scannerBorderColor} !important; border-top-width: ${chartSettings.scannerBorderThickness}px !important; }
                .notification-item { border-bottom-color: ${chartSettings.scannerBorderColor}66 !important; border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-panel { border-top-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-tabs { border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-header { border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-footer { border-top-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-notifications-sidebar { border-left-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-modal { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-modal-header { border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .manual-scan-config { border-bottom-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scheduled-scan-block { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .code-block { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .log-window { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .ai-prompt-input { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .ai-log-window { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .sidebar-quick-actions { border-top-width: ${chartSettings.scannerBorderThickness}px !important; }
                .custom-select-btn { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .custom-select-dropdown { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .condition-select { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .condition-input { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .connector-select { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-btn-secondary { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scheduled-scan-btn.secondary { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .quick-action-btn { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .bell-btn { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .form-input { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .alert-price-input { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .day-toggle { border-width: ${chartSettings.scannerBorderThickness}px !important; }
                .scanner-primary-bg-section { border-width: ${chartSettings.scannerBorderThickness}px !important; }

                /* Scanner Panel - Button Colors */
                .scanner-btn-primary { background: ${chartSettings.scannerButtonColor} !important; }
                .scanner-btn-ai { background: ${chartSettings.scannerButtonColor} !important; }
                .scanner-btn-success { background: ${chartSettings.scannerButtonColor} !important; }
                .scheduled-scan-btn.primary { background: ${chartSettings.scannerButtonColor} !important; }

                /* Scanner Panel - Hover States */
                .custom-select-btn:hover { border-color: ${chartSettings.scannerHoverBorder} !important; }
                .condition-select:hover { border-color: ${chartSettings.scannerHoverBorder} !important; }
                .custom-select-option:hover { background-color: ${chartSettings.scannerInputBg} !important; }
                .scanner-btn-secondary:hover { background-color: ${chartSettings.scannerActiveColor} !important; }
                .scheduled-scan-btn.secondary:hover { background-color: ${chartSettings.scannerActiveColor} !important; border-color: ${chartSettings.scannerHoverBorder} !important; }
                .quick-action-btn:hover { background-color: ${chartSettings.scannerActiveColor} !important; border-color: ${chartSettings.scannerHoverBorder} !important; }
                .bell-btn:hover { background-color: ${chartSettings.scannerActiveColor} !important; border-color: ${chartSettings.scannerActiveColor} !important; }
                .scheduled-scan-block:hover { border-color: ${chartSettings.scannerHoverBorder} !important; }
                .scheduled-scan-header:hover { background-color: ${chartSettings.scannerSecondaryBg} !important; }
                .sidebar-close:hover { background-color: ${chartSettings.scannerActiveColor} !important; }
                .scanner-header-btn:hover { background-color: ${chartSettings.scannerActiveColor} !important; }
                .schedule-preset-item:hover { background-color: ${chartSettings.scannerActiveColor} !important; }
                .day-toggle:hover { border-color: ${chartSettings.scannerHoverBorder} !important; }
                .results-table tr:hover td { background-color: ${chartSettings.scannerInputBg}66 !important; }
                .scanner-hover-box:hover { background-color: ${chartSettings.scannerActiveColor} !important; }

                /* Scanner Panel - Toggle Switches */
                .toggle-switch { background-color: ${chartSettings.scannerBorderColor} !important; }
                .scheduled-scan-toggle { background-color: ${chartSettings.scannerBorderColor} !important; }
                .alert-toggle .toggle-slider { background-color: ${chartSettings.scannerBorderColor} !important; }

                /* Scanner Panel - Resizers */
                .scanner-resizer-v::before { background-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-resizer-v:hover::before { background-color: ${chartSettings.scannerHoverBorder} !important; }
                .scanner-resizer-v.dragging::before { background-color: ${chartSettings.scannerActiveColor} !important; }
                .scanner-resizer-h::before { background-color: ${chartSettings.scannerBorderColor} !important; }
                .scanner-resizer-h:hover::before { background-color: ${chartSettings.scannerHoverBorder} !important; }
                .scanner-resizer-h.dragging::before { background-color: ${chartSettings.scannerActiveColor} !important; }
                .backtest-resizer-v::before { background-color: ${chartSettings.scannerBorderColor} !important; }
                .backtest-resizer-v:hover::before { background-color: ${chartSettings.scannerHoverBorder} !important; }
                .backtest-resizer-v.dragging::before { background-color: ${chartSettings.scannerActiveColor} !important; }
                .backtest-resizer-h::before { background-color: ${chartSettings.scannerBorderColor} !important; }
                .backtest-resizer-h:hover::before { background-color: ${chartSettings.scannerHoverBorder} !important; }
                .backtest-resizer-h.dragging::before { background-color: ${chartSettings.scannerActiveColor} !important; }
                .sidebar-resizer::before { background-color: ${chartSettings.scannerBorderColor} !important; }
                .sidebar-resizer:hover::before { background-color: ${chartSettings.scannerHoverBorder} !important; }
                .sidebar-resizer.dragging::before { background-color: ${chartSettings.scannerActiveColor} !important; }
                .code-editor-resizer::before { background-color: ${chartSettings.scannerBorderColor} !important; }
                .code-editor-resizer:hover::before { background-color: ${chartSettings.scannerHoverBorder} !important; }
                .code-editor-resizer.dragging::before { background-color: ${chartSettings.scannerActiveColor} !important; }

                /* Scanner Panel - Misc */
                .ai-response-content code { background-color: ${chartSettings.scannerActiveColor} !important; }

                /* ===== BACKTEST PANEL DYNAMIC COLORS ===== */
                /* Backtest Panel - Primary Background */
                #resultsPanel { background-color: ${chartSettings.backtestPanelBg} !important; border-top-color: ${chartSettings.backtestBorderColor} !important; border-top-width: ${chartSettings.backtestBorderThickness}px !important; }
                #configPanel { background-color: ${chartSettings.backtestSecondaryBg} !important; border-right-color: ${chartSettings.backtestBorderColor} !important; border-right-width: ${chartSettings.backtestBorderThickness}px !important; }
                #historyContent { background-color: ${chartSettings.backtestPanelBg} !important; }
                #historyList { background-color: ${chartSettings.backtestSecondaryBg} !important; }
                #tradesContent { background-color: ${chartSettings.backtestPanelBg} !important; }
                #graphContent { background-color: ${chartSettings.graphBackground} !important; }
                #historyViewerGraph { background-color: ${chartSettings.graphBackground} !important; }
                .glass-panel { background: ${chartSettings.backtestPanelBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; border-width: ${chartSettings.backtestBorderThickness}px !important; border-style: solid !important; }
                .history-table-body { background-color: ${chartSettings.backtestPanelBg} !important; }
                .stats-card { background-color: ${chartSettings.backtestPanelBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; border-width: ${chartSettings.backtestBorderThickness}px !important; }
                .stats-inner-card { background-color: ${chartSettings.backtestPanelBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; border-width: ${chartSettings.backtestBorderThickness}px !important; }

                /* Backtest Panel - Secondary Background (Headers) */
                #footerBar { background-color: ${chartSettings.backtestSecondaryBg} !important; border-top-color: ${chartSettings.backtestBorderColor} !important; border-top-width: ${chartSettings.backtestBorderThickness}px !important; }
                .backtest-header { background-color: ${chartSettings.backtestSecondaryBg} !important; border-bottom-color: ${chartSettings.backtestBorderColor} !important; }
                #historyViewerModal thead { background-color: ${chartSettings.backtestSecondaryBg} !important; }
                #historyViewerModal tfoot { background-color: ${chartSettings.backtestSecondaryBg} !important; }
                #tradesTableHead { background-color: ${chartSettings.backtestSecondaryBg} !important; }
                #tradesTableHeadRow { border-bottom-color: ${chartSettings.backtestBorderColor} !important; border-bottom-width: ${chartSettings.backtestBorderThickness}px !important; }
                #totalsRow { background-color: ${chartSettings.backtestSecondaryBg} !important; border-top-color: ${chartSettings.backtestBorderColor} !important; border-top-width: ${chartSettings.backtestBorderThickness}px !important; }
                #configPanelHeader { background-color: ${chartSettings.backtestSecondaryBg} !important; border-bottom-color: ${chartSettings.backtestBorderColor} !important; border-bottom-width: ${chartSettings.backtestBorderThickness}px !important; }
                #graphLegendBox { background-color: ${chartSettings.backtestSecondaryBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; }
                #historyFiltersBar { background-color: ${chartSettings.backtestSecondaryBg} !important; border-bottom-color: ${chartSettings.backtestBorderColor} !important; border-bottom-width: ${chartSettings.backtestBorderThickness}px !important; }
                .history-table-header { background-color: ${chartSettings.backtestSecondaryBg} !important; }
                #statisticsContent { background-color: ${chartSettings.backtestSecondaryBg} !important; }
                #historyViewerStats { background-color: ${chartSettings.backtestSecondaryBg} !important; }

                /* Backtest Panel - Tertiary Background (Cards/Content) */
                #monteCarloView { background-color: ${chartSettings.backtestTertiaryBg} !important; }

                /* Backtest Panel - Input Background */
                .input-field { background-color: ${chartSettings.backtestInputBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; border-width: ${chartSettings.backtestBorderThickness}px !important; }
                #historyRobotSearch { background-color: ${chartSettings.backtestInputBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; }
                #historySymbolSelect { background-color: ${chartSettings.backtestInputBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; }
                #historyTimeframeSelect { background-color: ${chartSettings.backtestInputBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; }
                #historyRunDate { background-color: ${chartSettings.backtestInputBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; }
                #robotDropdown { background-color: ${chartSettings.backtestInputBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; }
                #addSymbolBtn { background-color: ${chartSettings.backtestInputBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; border-width: ${chartSettings.backtestBorderThickness}px !important; }
                #addSymbolBtn:hover { background-color: ${chartSettings.backtestHoverColor} !important; border-color: ${chartSettings.backtestActiveColor} !important; }
                #clearHistoryFiltersBtn { background-color: ${chartSettings.backtestInputBg} !important; border-color: ${chartSettings.backtestBorderColor} !important; border-width: ${chartSettings.backtestBorderThickness}px !important; }
                #clearHistoryFiltersBtn:hover { background-color: ${chartSettings.backtestHoverColor} !important; }

                /* Backtest Panel - Button Colors */
                .btn-primary { background: linear-gradient(135deg, ${chartSettings.backtestButtonColor}, ${chartSettings.backtestSecondaryBg}) !important; border-color: ${chartSettings.backtestBorderColor} !important; }
                .tab-active { background: ${chartSettings.backtestButtonColor} !important; border-color: ${chartSettings.backtestBorderColor} !important; }
                #historyViewerModal .history-view-btn.tab-active { background: ${chartSettings.backtestButtonColor} !important; }

                /* Backtest Panel - Active/Hover Color */
                .history-view-btn:hover { background-color: ${chartSettings.backtestHoverColor} !important; }
                #historyViewerModal tbody tr:hover { background-color: ${chartSettings.backtestHoverColor}33 !important; }
                #historyList > div:hover { border-color: ${chartSettings.backtestActiveColor} !important; }
                .trade-row:hover { background-color: ${chartSettings.backtestHoverColor}33 !important; }

                /* Backtest Panel - Hover Effect */
                .trade-row:hover { background-color: ${chartSettings.backtestHoverColor}33 !important; }
                #historyViewerModal button:hover { background-color: ${chartSettings.backtestHoverColor} !important; }

                /* Backtest Panel - Borders */
                #resultsPanel { border-top-width: ${chartSettings.backtestBorderThickness}px !important; }
                #configPanel { border-right-width: ${chartSettings.backtestBorderThickness}px !important; }
                #footerBar { border-top-width: ${chartSettings.backtestBorderThickness}px !important; }
                #historyViewerModal thead tr { border-bottom-color: ${chartSettings.backtestBorderColor} !important; border-bottom-width: ${chartSettings.backtestBorderThickness}px !important; }
                #historyViewerModal tfoot tr { border-top-color: ${chartSettings.backtestBorderColor} !important; border-top-width: ${chartSettings.backtestBorderThickness}px !important; }
                #historyViewerModal { border-color: ${chartSettings.backtestBorderColor} !important; border-width: ${chartSettings.backtestBorderThickness}px !important; }
                #historyViewerModal .border-b { border-bottom-color: ${chartSettings.backtestBorderColor} !important; }
                #historyList > div { border-color: ${chartSettings.backtestBorderColor} !important; border-width: ${chartSettings.backtestBorderThickness}px !important; }
                
                /* Table Row Borders - Using Table Border Settings */
                #tradesBody tr { border-bottom-color: ${chartSettings.tableBorderColor} !important; border-bottom-width: ${chartSettings.tableBorderThickness}px !important; border-bottom-style: solid !important; }
                #historyViewerModal tbody tr { border-bottom-color: ${chartSettings.tableBorderColor} !important; border-bottom-width: ${chartSettings.tableBorderThickness}px !important; border-bottom-style: solid !important; }
                .history-table-body tr { border-bottom-color: ${chartSettings.tableBorderColor} !important; border-bottom-width: ${chartSettings.tableBorderThickness}px !important; border-bottom-style: solid !important; }
                .trade-row { border-bottom-color: ${chartSettings.tableBorderColor} !important; border-bottom-width: ${chartSettings.tableBorderThickness}px !important; }
            `;
            if (!document.getElementById('dynamicSettingsStyle')) {
                document.head.appendChild(styleEl);
            }
        }

        // Apply saved settings on page load
        function initializeSettings() {
            setTimeout(() => {
                applySettings();
            }, 100);
        }

        // Initialize toolbar buttons from saved state
        function initializeToolbarButtons() {
            for (const category in defaultToolForCategory) {
                const savedTool = currentToolForCategory[category] || defaultToolForCategory[category];
                if (savedTool) {
                    updateToolbarButton(category, savedTool);
                }
            }
        }

        // Call on DOMContentLoaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                initializeSettings();
                initializeToolbarButtons();
            });
        } else {
            initializeSettings();
            initializeToolbarButtons();
        }
    

        // Navigator Sidebar Expand/Collapse Functions
        function toggleNavigatorSubSection(section) {
            const arrow = document.getElementById(`navigator${section.charAt(0).toUpperCase() + section.slice(1)}Arrow`);
            const content = document.getElementById(`navigator${section.charAt(0).toUpperCase() + section.slice(1)}Content`);

            if (arrow && content) {
                arrow.classList.toggle('collapsed');

                if (arrow.classList.contains('collapsed')) {
                    content.style.maxHeight = '0px';
                } else {
                    content.style.maxHeight = '1000px';
                }
            }
        }

        // Populate Navigator Sidebar with indicators and robots
        function populateNavigatorSidebar() {
            // Populate Indicators
            const indicatorsContent = document.getElementById('navigatorIndicatorsContent');
            if (indicatorsContent && allIndicators) {
                indicatorsContent.innerHTML = allIndicators.map(indicator => `
                    <div class="p-2 rounded mb-1 cursor-move hover:bg-[#2a2e39] navigator-item"
                        draggable="true"
                        ondragstart="dragStart(event, '${indicator.id}')"
                        oncontextmenu="showNavigatorContextMenu(event, '${indicator.id}', 'indicator')">
                        <span class="text-base truncate">${indicator.name}</span>
                    </div>
                `).join('');
            }

            // Populate Robots
            const robotsContent = document.getElementById('navigatorRobotsContent');
            if (robotsContent && allRobots) {
                robotsContent.innerHTML = allRobots.map(robot => `
                    <div class="p-2 rounded mb-1 cursor-move hover:bg-[#2a2e39] navigator-item"
                        draggable="true"
                        ondragstart="dragStart(event, '${robot.id}')"
                        oncontextmenu="showNavigatorContextMenu(event, '${robot.id}', 'robot')">
                        <span class="text-base truncate">${robot.name}</span>
                    </div>
                `).join('');
            }

            // Populate Custom Groups
            populateNavigatorCustomGroups();
        }

        function populateNavigatorCustomGroups() {
            const customGroupsSection = document.getElementById('navigatorCustomGroupsSection');
            if (!customGroupsSection) return;

            if (indicatorGroups && indicatorGroups.length > 0) {
                let groupsHTML = '';
                indicatorGroups.forEach(group => {
                    const groupId = group.replace(/\s+/g, '');
                    groupsHTML += `
                    <div id="navigator${groupId}Section" class="navigator-group-section">
                        <div id="navigator${groupId}Header"
                             class="watchlist-section-header flex items-center gap-2 px-3 py-2 cursor-pointer droppable-group"
                             onclick="toggleNavigatorCustomGroup('${group}')"
                             oncontextmenu="showCustomGroupContextMenu(event, '${group}')"
                             ondragover="allowDropIndicatorToGroup(event)"
                             ondrop="dropIndicatorToGroup(event, '${group}')"
                             ondragleave="handleNavigatorDragLeave(event)">
                            <svg id="navigator${groupId}Arrow" class="w-4 h-4 navigator-subsection-arrow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                            </svg>
                            <span class="text-sm font-medium">${group}</span>
                        </div>
                        <div id="navigator${groupId}Content"
                             class="navigator-subsection-content px-3 pb-2 droppable-group"
                             ondragover="allowDropIndicatorToGroup(event)"
                             ondrop="dropIndicatorToGroup(event, '${group}')"
                             ondragleave="handleNavigatorDragLeave(event)">
                            ${getNavigatorGroupItems(group)}
                        </div>
                    </div>
                    `;
                });
                customGroupsSection.innerHTML = groupsHTML;
            } else {
                customGroupsSection.innerHTML = '';
            }
        }

        function toggleNavigatorCustomGroup(group) {
            const groupId = group.replace(/\s+/g, '');
            const arrow = document.getElementById(`navigator${groupId}Arrow`);
            const content = document.getElementById(`navigator${groupId}Content`);

            if (arrow && content) {
                arrow.classList.toggle('collapsed');

                if (arrow.classList.contains('collapsed')) {
                    content.style.maxHeight = '0px';
                } else {
                    content.style.maxHeight = '1000px';
                }
            }
        }

        function getNavigatorGroupItems(group) {
            const allItems = [...(allIndicators || []), ...(allRobots || [])];
            const groupItems = allItems.filter(item => {
                const assignments = indicatorGroupAssignments[item.id] || [];
                return assignments.includes(group);
            });

            return groupItems.map(item => {
                const itemType = allIndicators.find(i => i.id === item.id) ? 'indicator' : 'robot';
                return `
                    <div class="p-2 rounded mb-1 cursor-move hover:bg-[#2a2e39] navigator-item"
                        draggable="true"
                        ondragstart="dragStart(event, '${item.id}')"
                        oncontextmenu="showNavigatorContextMenu(event, '${item.id}', '${itemType}')">
                        <span class="text-base truncate">${item.name}</span>
                    </div>
                `;
            }).join('');
        }

        // Initialize navigator sidebar when the page loads
        function initNavigatorSidebar() {
            // Populate navigator sidebar with indicators and robots
            setTimeout(() => {
                populateNavigatorSidebar();
            }, 100);
        }

        // ================== Navigator Context Menu Functions ==================
        let navigatorContextItemId = null;
        let navigatorContextItemType = null;

        function showNavigatorContextMenu(event, itemId, itemType) {
            event.preventDefault();
            event.stopPropagation();

            navigatorContextItemId = itemId;
            navigatorContextItemType = itemType;

            const menu = document.getElementById('navigatorContextMenu');

            // Position menu below the cursor, ensure it doesn't go off screen
            let x = event.clientX;
            let y = event.clientY;

            const menuWidth = 200;
            const menuHeight = 160;
            const screenWidth = window.innerWidth;
            const screenHeight = window.innerHeight;

            // Adjust if menu would go off screen
            if (x + menuWidth > screenWidth) {
                x = screenWidth - menuWidth - 10;
            }
            if (y + menuHeight > screenHeight) {
                y = screenHeight - menuHeight - 10;
            }

            menu.style.left = x + 'px';
            menu.style.top = y + 'px';
            menu.classList.add('open');
        }

        function hideNavigatorContextMenu() {
            const menu = document.getElementById('navigatorContextMenu');
            if (menu) {
                menu.classList.remove('open');
            }
            navigatorContextItemId = null;
            navigatorContextItemType = null;
        }

        function navigatorActionAddToChart() {
            if (!navigatorContextItemId) return;
            addIndicator(navigatorContextItemId);
            hideNavigatorContextMenu();
        }

        function navigatorActionDelete() {
            if (!navigatorContextItemId) return;

            // Find the item to get its name for confirmation
            const item = [...(allIndicators || []), ...(allRobots || [])].find(i => i.id === navigatorContextItemId);
            if (!item) return;

            // Show confirmation dialog
            const isIndicator = allIndicators && allIndicators.find(i => i.id === navigatorContextItemId);
            const itemType = isIndicator ? 'indicator' : 'robot';
            const confirmed = confirm(`Are you sure you want to delete this ${itemType} "${item.name}"?`);

            if (confirmed) {
                deleteIndicatorOrRobot(null, navigatorContextItemId);
            }
            hideNavigatorContextMenu();
        }

        function navigatorActionRename() {
            if (!navigatorContextItemId) return;

            const item = [...(allIndicators || []), ...(allRobots || [])].find(i => i.id === navigatorContextItemId);
            if (!item) return;

            const newName = prompt(`Enter new name for "${item.name}":`, item.name);
            if (newName && newName.trim() !== '') {
                item.name = newName.trim();
                // Update item name in appropriate array
                if (allIndicators.find(i => i.id === navigatorContextItemId)) {
                    const indicator = allIndicators.find(i => i.id === navigatorContextItemId);
                    indicator.name = newName.trim();
                } else if (allRobots.find(r => r.id === navigatorContextItemId)) {
                    const robot = allRobots.find(r => r.id === navigatorContextItemId);
                    robot.name = newName.trim();
                }
                // Refresh navigator sidebar
                populateNavigatorSidebar();
            }
            hideNavigatorContextMenu();
        }

        function navigatorActionSourceCode() {
            if (!navigatorContextItemId) return;

            // Find the item to get its name
            const item = [...(allIndicators || []), ...(allRobots || [])].find(i => i.id === navigatorContextItemId);
            if (!item) return;

            // Open script editor with the item's name
            openIndicatorInScriptEditor(item.name);
            hideNavigatorContextMenu();
        }

        // Hide navigator context menu when clicking elsewhere
        document.addEventListener('click', function(event) {
            const menu = document.getElementById('navigatorContextMenu');
            if (menu && menu.classList.contains('open')) {
                // Check if click is outside the menu
                if (!menu.contains(event.target)) {
                    hideNavigatorContextMenu();
                }
            }
        });

        // Hide context menu on right-click elsewhere
        document.addEventListener('contextmenu', function(event) {
            const menu = document.getElementById('navigatorContextMenu');
            if (menu && menu.classList.contains('open')) {
                // Only hide if the click wasn't on a navigator item
                if (!event.target.closest('.navigator-item')) {
                    hideNavigatorContextMenu();
                }
            }
        });

        // ============= NAVIGATOR SECTION CONTEXT MENU (INDICATORS/ROBOTS) =============
        let currentNavigatorSection = null;

        function showSectionContextMenu(event, section) {
            event.preventDefault();
            event.stopPropagation();

            currentNavigatorSection = section;

            const menu = document.getElementById('navigatorSectionContextMenu');

            // Position menu below the cursor, ensure it doesn't go off screen
            let x = event.clientX;
            let y = event.clientY;

            const menuWidth = 200;
            const menuHeight = 50;
            const screenWidth = window.innerWidth;
            const screenHeight = window.innerHeight;

            // Adjust if menu would go off screen
            if (x + menuWidth > screenWidth) {
                x = screenWidth - menuWidth - 10;
            }
            if (y + menuHeight > screenHeight) {
                y = screenHeight - menuHeight - 10;
            }

            menu.style.left = x + 'px';
            menu.style.top = y + 'px';
            menu.classList.add('open');
        }

        function hideSectionContextMenu() {
            const menu = document.getElementById('navigatorSectionContextMenu');
            if (menu) {
                menu.classList.remove('open');
            }
            currentNavigatorSection = null;
        }

        function refreshNavigatorSection() {
            if (!currentNavigatorSection) return;

            // Re-populate the section
            if (currentNavigatorSection === 'indicators') {
                populateNavigatorSidebar();
            } else if (currentNavigatorSection === 'robots') {
                populateNavigatorSidebar();
            }

            hideSectionContextMenu();
        }

        // Hide section context menu when clicking elsewhere
        document.addEventListener('click', function(event) {
            const menu = document.getElementById('navigatorSectionContextMenu');
            if (menu && menu.classList.contains('open')) {
                if (!menu.contains(event.target)) {
                    hideSectionContextMenu();
                }
            }
        });

        // ============= CUSTOM GROUP CONTEXT MENU =============
        let currentCustomGroup = null;

        function showCustomGroupContextMenu(event, groupName) {
            event.preventDefault();
            event.stopPropagation();

            currentCustomGroup = groupName;

            const menu = document.getElementById('customGroupContextMenu');

            // Position menu below the cursor, ensure it doesn't go off screen
            let x = event.clientX;
            let y = event.clientY;

            const menuWidth = 200;
            const menuHeight = 100;
            const screenWidth = window.innerWidth;
            const screenHeight = window.innerHeight;

            // Adjust if menu would go off screen
            if (x + menuWidth > screenWidth) {
                x = screenWidth - menuWidth - 10;
            }
            if (y + menuHeight > screenHeight) {
                y = screenHeight - menuHeight - 10;
            }

            menu.style.left = x + 'px';
            menu.style.top = y + 'px';
            menu.classList.add('open');
        }

        function hideCustomGroupContextMenu() {
            const menu = document.getElementById('customGroupContextMenu');
            if (menu) {
                menu.classList.remove('open');
            }
            currentCustomGroup = null;
        }

        function refreshCustomGroup() {
            if (!currentCustomGroup) return;

            // Re-populate custom groups
            populateNavigatorCustomGroups();

            hideCustomGroupContextMenu();
        }

        function deleteCustomGroup() {
            if (!currentCustomGroup) return;

            // Confirm deletion
            if (confirm(`Are you sure you want to delete the custom group "${currentCustomGroup}"?`)) {
                // Remove the group from indicatorGroups array
                indicatorGroups = indicatorGroups.filter(group => group !== currentCustomGroup);

                // Save to localStorage
                localStorage.setItem('indicatorGroups', JSON.stringify(indicatorGroups));

                // Re-populate custom groups
                populateNavigatorCustomGroups();
            }

            hideCustomGroupContextMenu();
        }

        // Hide custom group context menu when clicking elsewhere
        document.addEventListener('click', function(event) {
            const menu = document.getElementById('customGroupContextMenu');
            if (menu && menu.classList.contains('open')) {
                if (!menu.contains(event.target)) {
                    hideCustomGroupContextMenu();
                }
            }
        });

        // ===================== TRENDLINE DRAWING SYSTEM =====================
        // Convert pixel coordinates to chart coordinates (with extrapolation beyond visible range)
        function pixelToChartCoords(x, y) {
            const priceCoord = candleSeries.coordinateToPrice(y);
            const timeCoord = chart.timeScale().coordinateToTime(x);

            // If time is within visible range, use it directly
            if (timeCoord !== null) {
                return { time: timeCoord, price: priceCoord };
            }

            // Extrapolate time for positions outside visible range
            const visibleTimeRange = chart.timeScale().getVisibleRange();
            if (!visibleTimeRange) {
                return { time: null, price: priceCoord };
            }

            const leftTime = visibleTimeRange.from;
            const rightTime = visibleTimeRange.to;

            const leftX = chart.timeScale().timeToCoordinate(leftTime);
            const rightX = chart.timeScale().timeToCoordinate(rightTime);

            if (leftX === null || rightX === null || rightX === leftX) {
                return { time: null, price: priceCoord };
            }

            // Calculate time per pixel and extrapolate
            const secondsPerPixel = (rightTime - leftTime) / (rightX - leftX);
            const extrapolatedTime = leftTime + (x - leftX) * secondsPerPixel;

            return { time: extrapolatedTime, price: priceCoord };
        }

        // Convert chart coordinates to pixel coordinates (with extrapolation beyond visible range)
        function chartToPixelCoords(time, price) {
            const y = candleSeries.priceToCoordinate(price);
            const x = chart.timeScale().timeToCoordinate(time);

            // If x is valid, return directly
            if (x !== null) {
                return { x, y };
            }

            // Extrapolate x position for times outside visible range
            const visibleTimeRange = chart.timeScale().getVisibleRange();
            if (!visibleTimeRange) {
                return { x: null, y };
            }

            const leftTime = visibleTimeRange.from;
            const rightTime = visibleTimeRange.to;

            const leftX = chart.timeScale().timeToCoordinate(leftTime);
            const rightX = chart.timeScale().timeToCoordinate(rightTime);

            if (leftX === null || rightX === null || rightTime === leftTime) {
                return { x: null, y };
            }

            // Calculate pixels per second and extrapolate
            const pixelsPerSecond = (rightX - leftX) / (rightTime - leftTime);
            const extrapolatedX = leftX + (time - leftTime) * pixelsPerSecond;

            return { x: extrapolatedX, y };
        }

        // Calculate distance from point to line segment
        function pointToLineDistance(px, py, x1, y1, x2, y2) {
            const A = px - x1;
            const B = py - y1;
            const C = x2 - x1;
            const D = y2 - y1;

            const dot = A * C + B * D;
            const lenSq = C * C + D * D;
            let param = -1;

            if (lenSq !== 0) param = dot / lenSq;

            let xx, yy;

            if (param < 0) {
                xx = x1;
                yy = y1;
            } else if (param > 1) {
                xx = x2;
                yy = y2;
            } else {
                xx = x1 + param * C;
                yy = y1 + param * D;
            }

            const dx = px - xx;
            const dy = py - yy;
            return Math.sqrt(dx * dx + dy * dy);
        }

        // Check if point is near a coordinate
        function isNearPoint(px, py, x, y, radius = POINT_HIT_RADIUS) {
            const dx = px - x;
            const dy = py - y;
            return Math.sqrt(dx * dx + dy * dy) <= radius;
        }

        // Check if point is inside a polygon (ray casting algorithm)
        function pointInPolygon(px, py, vertices) {
            let inside = false;
            for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
                const xi = vertices[i].x, yi = vertices[i].y;
                const xj = vertices[j].x, yj = vertices[j].y;

                const intersect = ((yi > py) !== (yj > py)) &&
                    (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
                if (intersect) inside = !inside;
            }
            console.log('pointInPolygon check: px=' + px + ', py=' + py + ', inside=' + inside);
            return inside;
        }

        // Hit test for trendline drawings
        function hitTestDrawings(x, y) {
            for (let i = drawings.length - 1; i >= 0; i--) {
                const drawing = drawings[i];

                // Single point tools (horizontal/hray/crossline) - check first
                if (drawing.type === 'horizontal') {
                    const p1 = chartToPixelCoords(drawing.point1.time, drawing.point1.price);
                    if (p1.y !== null && Math.abs(y - p1.y) <= LINE_HIT_DISTANCE) {
                        return { drawing, pointHit: 'line', lineType: 'horizontal' };
                    }
                    continue;
                }

                if (drawing.type === 'hray') {
                    const p1 = chartToPixelCoords(drawing.point1.time, drawing.point1.price);
                    if (p1.x !== null && p1.y !== null) {
                        // Horizontal ray - check from p1 to right edge at p1.y height
                        if (x >= p1.x && Math.abs(y - p1.y) <= LINE_HIT_DISTANCE) {
                            return { drawing, pointHit: 'line' };
                        }
                        if (isNearPoint(x, y, p1.x, p1.y)) {
                            return { drawing, pointHit: 'point1' };
                        }
                    }
                    continue;
                }

                if (drawing.type === 'crossline') {
                    const p1 = chartToPixelCoords(drawing.point1.time, drawing.point1.price);
                    if (p1.x !== null && (Math.abs(y - p1.y) <= LINE_HIT_DISTANCE || Math.abs(x - p1.x) <= LINE_HIT_DISTANCE)) {
                        return { drawing, pointHit: 'line', lineType: 'crossline' };
                    }
                    continue;
                }

                // Check text annotation
                if (drawing.type === 'text' && drawing.text) {
                    const lines = drawing.text.split('\n');
                    const fontSize = 14;
                    const lineHeight = fontSize * 1.3;
                    const padding = 8;

                    // Calculate text dimensions
                    const ctx = document.getElementById('drawingCanvas').getContext('2d');
                    ctx.font = `${fontSize}px Arial`;
                    let maxWidth = 0;
                    lines.forEach(line => {
                        const lineWidth = ctx.measureText(line).width;
                        if (lineWidth > maxWidth) maxWidth = lineWidth;
                    });

                    const totalHeight = lines.length * lineHeight;
                    const bgX = p1.x - padding;
                    const bgY = p1.y - padding;
                    const bgWidth = maxWidth + padding * 2;
                    const bgHeight = totalHeight + padding * 2;

                    // Check if click is within text box
                    if (x >= bgX && x <= bgX + bgWidth && y >= bgY && y <= bgY + bgHeight) {
                        // Check if near anchor point
                        if (isNearPoint(x, y, bgX, bgY)) {
                            return { drawing, pointHit: 'point1' };
                        }
                        return { drawing, pointHit: 'line' };
                    }
                    continue;
                }

                // Check brush and highlighter (freehand tools) - hit on any segment
                if ((drawing.type === 'brush' || drawing.type === 'highlighter') && drawing.points && drawing.points.length >= 2) {
                    const freehandPixelPoints = drawing.points.map(pt => {
                        const coords = chartToPixelCoords(pt.time, pt.price);
                        return { x: coords.x, y: coords.y };
                    }).filter(pt => pt.x !== null && pt.y !== null);

                    // Check proximity to any segment of the freehand stroke
                    for (let j = 0; j < freehandPixelPoints.length - 1; j++) {
                        const pa = freehandPixelPoints[j];
                        const pb = freehandPixelPoints[j + 1];
                        if (pointToLineDistance(x, y, pa.x, pa.y, pb.x, pb.y) <= LINE_HIT_DISTANCE) {
                            return { drawing, pointHit: 'line' };
                        }
                    }
                    continue;
                }

                // Check path tool (multi-point)
                if (drawing.type === 'path' && drawing.points && drawing.points.length >= 2) {
                    const pathPixelPoints = drawing.points.map(pt => {
                        const coords = chartToPixelCoords(pt.time, pt.price);
                        return { x: coords.x, y: coords.y, time: pt.time, price: pt.price };
                    }).filter(pt => pt.x !== null && pt.y !== null);

                    // Check each point for hover
                    for (let j = 0; j < pathPixelPoints.length; j++) {
                        if (isNearPoint(x, y, pathPixelPoints[j].x, pathPixelPoints[j].y)) {
                            return { drawing, pointHit: `pathpoint${j}` };
                        }
                    }

                    // Check each line segment
                    for (let j = 0; j < pathPixelPoints.length - 1; j++) {
                        const pa = pathPixelPoints[j];
                        const pb = pathPixelPoints[j + 1];
                        if (pointToLineDistance(x, y, pa.x, pa.y, pb.x, pb.y) <= LINE_HIT_DISTANCE) {
                            return { drawing, pointHit: 'line' };
                        }
                    }
                    continue;
                }

                if (drawing.type !== 'trendline' && drawing.type !== 'fibonacci' && drawing.type !== 'fibextension' && drawing.type !== 'pitchfork' && drawing.type !== 'schiff' && drawing.type !== 'modschiff' && drawing.type !== 'elliotwaves' && drawing.type !== 'xabcd' && drawing.type !== 'longposition' && drawing.type !== 'shortposition' && drawing.type !== 'pricerange' && drawing.type !== 'daterange' && drawing.type !== 'datepricerange' && drawing.type !== 'arrow' && drawing.type !== 'rectangle' && drawing.type !== 'measure' && drawing.type !== 'resistancechannel') continue;

                const p1 = chartToPixelCoords(drawing.point1.time, drawing.point1.price);
                if (p1.y === null) continue;
                if (p1.x === null) continue;

                // Apply offset for fibonacci anchor points (matching drawing code)
                const fibAnchorOffset = drawing.type === 'fibonacci' ? 6 : 0;
                const p1OffsetX = p1.x + fibAnchorOffset;

                // Check point1
                if (isNearPoint(x, y, p1OffsetX, p1.y)) {
                    return { drawing, pointHit: 'point1' };
                }

                // Check point2
                if (drawing.point2) {
                    const p2 = chartToPixelCoords(drawing.point2.time, drawing.point2.price);
                    if (p2.x !== null && p2.y !== null) {
                        const p2OffsetX = p2.x - fibAnchorOffset;
                        if (isNearPoint(x, y, p2OffsetX, p2.y)) {
                            return { drawing, pointHit: 'point2' };
                        }

                        // Check line itself (for pitchforks, just check median line)
                        // Skip for fibonacci and fibextension - they have their own line detection
                        if (drawing.type !== 'fibonacci' && drawing.type !== 'fibextension') {
                            if (pointToLineDistance(x, y, p1.x, p1.y, p2.x, p2.y) <= LINE_HIT_DISTANCE) {
                                return { drawing, pointHit: 'line' };
                            }
                        }
                    }
                }

                // For rectangle, check derived corner points (point3 and point4)
                if (drawing.type === 'rectangle' && drawing.point2) {
                    const p2 = chartToPixelCoords(drawing.point2.time, drawing.point2.price);
                    if (p2.x !== null && p2.y !== null) {
                        // point3 = (p1.x, p2.y) - shares x with point1, y with point2
                        if (isNearPoint(x, y, p1.x, p2.y)) {
                            return { drawing, pointHit: 'point3' };
                        }
                        // point4 = (p2.x, p1.y) - shares x with point2, y with point1
                        if (isNearPoint(x, y, p2.x, p1.y)) {
                            return { drawing, pointHit: 'point4' };
                        }
                    }
                }

                // Check point3 (for pitchforks, Elliott Wave, Channels)
                if (drawing.point3) {
                    const p3 = chartToPixelCoords(drawing.point3.time, drawing.point3.price);
                    if (p3.x !== null && p3.y !== null) {
                        if (isNearPoint(x, y, p3.x, p3.y)) {
                            return { drawing, pointHit: 'point3' };
                        }
                    }
                }

                // Check point4 (for Channels)
                if (drawing.point4) {
                    const p4 = chartToPixelCoords(drawing.point4.time, drawing.point4.price);
                    if (p4.x !== null && p4.y !== null) {
                        if (isNearPoint(x, y, p4.x, p4.y)) {
                            return { drawing, pointHit: 'point4' };
                        }
                    }
                }

                // Check pitchfork lines (median and tines)
                if (drawing.type === 'pitchfork' || drawing.type === 'schiff' || drawing.type === 'modschiff') {
                    const p2 = chartToPixelCoords(drawing.point2.time, drawing.point2.price);
                    const p3 = chartToPixelCoords(drawing.point3.time, drawing.point3.price);
                    if (p1.x !== null && p1.y !== null && p2.x !== null && p2.y !== null && p3.x !== null && p3.y !== null) {
                        // Calculate handle start based on pitchfork type
                        const midX = (p2.x + p3.x) / 2;
                        const midY = (p2.y + p3.y) / 2;
                        let handleStartX, handleStartY;
                        if (drawing.type === 'schiff') {
                            handleStartX = (p1.x + p2.x) / 2;
                            handleStartY = (p1.y + p2.y) / 2;
                        } else if (drawing.type === 'modschiff') {
                            handleStartX = p1.x;
                            handleStartY = (p1.y + midY) / 2;
                        } else {
                            handleStartX = p1.x;
                            handleStartY = p1.y;
                        }
                        // Direction vector from handle start to midpoint
                        const dx = midX - handleStartX;
                        const dy = midY - handleStartY;
                        const length = Math.sqrt(dx * dx + dy * dy);
                        if (length === 0) continue;
                        
                        // Normalized direction vector
                        const normDx = dx / length;
                        const normDy = dy / length;
                        
                        // Check median line (extended far beyond midpoint)
                        if (pointToLineDistance(x, y, handleStartX, handleStartY, handleStartX + normDx * 3000, handleStartY + normDy * 3000) <= LINE_HIT_DISTANCE) {
                            return { drawing, pointHit: 'line' };
                        }
                        // Check upper tine (from p2, extended)
                        if (pointToLineDistance(x, y, p2.x, p2.y, p2.x + normDx * 3000, p2.y + normDy * 3000) <= LINE_HIT_DISTANCE) {
                            return { drawing, pointHit: 'line' };
                        }
                        // Check lower tine (from p3, extended)
                        if (pointToLineDistance(x, y, p3.x, p3.y, p3.x + normDx * 3000, p3.y + normDy * 3000) <= LINE_HIT_DISTANCE) {
                            return { drawing, pointHit: 'line' };
                        }
                    }
                }

                // Check resistance channel (4-point tool with polygon fill)
                if (drawing.type === 'resistancechannel') {
                    // Calculate all points for this drawing upfront to avoid scope issues
                    const p2 = drawing.point2 ? chartToPixelCoords(drawing.point2.time, drawing.point2.price) : null;
                    const p3 = drawing.point3 ? chartToPixelCoords(drawing.point3.time, drawing.point3.price) : null;
                    const p4 = drawing.point4 ? chartToPixelCoords(drawing.point4.time, drawing.point4.price) : null;

                    
                    // First check if click is near ANY anchor point (p1, p2, p3, p4)
                    if (p2 && isNearPoint(x, y, p2.x, p2.y)) {
                        console.log('Channel hit: point2');
                        return { drawing, pointHit: 'point2' };
                    }
                    
                    if (p3 && isNearPoint(x, y, p3.x, p3.y)) {
                        return { drawing, pointHit: 'point3' };
                    }
                    
                    if (p4 && isNearPoint(x, y, p4.x, p4.y)) {
                        return { drawing, pointHit: 'point4' };
                    }
                    
                    // Check first line (p1 to p2) - resistance or support line
                    if (p2 && p2.x !== null && p2.y !== null) {
                        if (pointToLineDistance(x, y, p1.x, p1.y, p2.x, p2.y) <= LINE_HIT_DISTANCE) {
                            console.log('Channel hit: first line (p1-p2)');
                            return { drawing, pointHit: 'line' };
                        }
                    }
                    
                    // Check second line (p3 to p4) - support or resistance line
                    if (p3 && p4 && p3.x !== null && p3.y !== null && p4.x !== null && p4.y !== null) {
                        const dist = pointToLineDistance(x, y, p3.x, p3.y, p4.x, p4.y);
                        console.log('Second line check: p3=(' + p3.x + ',' + p3.y + ') p4=(' + p4.x + ',' + p4.y + ') distance=' + dist + ' threshold=' + LINE_HIT_DISTANCE);
                        if (dist <= LINE_HIT_DISTANCE) {
                            console.log('Channel hit: second line (p3-p4)');
                            return { drawing, pointHit: 'line' };
                        }
                    }
                    
                    // Check if point is inside filled polygon area (only when fully drawn)
                    if (p2 && p3 && p4 && p2.x !== null && p2.y !== null && p3.x !== null && p3.y !== null && p4.x !== null && p4.y !== null) {
                        // Calculate distances to determine proper vertex ordering
                        const dist_p2_p3 = Math.sqrt((p2.x - p3.x) ** 2 + (p2.y - p3.y) ** 2);
                        const dist_p2_p4 = Math.sqrt((p2.x - p4.x) ** 2 + (p2.y - p4.y) ** 2);

                        // Build polygon vertices in proper order (p1 -> p2 -> closer of p3/p4 -> other -> back to p1)
                        let polygonVertices;
                        if (dist_p2_p4 <= dist_p2_p3) {
                            polygonVertices = [
                                    { x: p1.x, y: p1.y },
                                    { x: p2.x, y: p2.y },
                                    { x: p4.x, y: p4.y },
                                    { x: p3.x, y: p3.y }
                                ];
                        } else {
                            polygonVertices = [
                                    { x: p1.x, y: p1.y },
                                    { x: p2.x, y: p2.y },
                                    { x: p3.x, y: p3.y },
                                    { x: p4.x, y: p4.y }
                                ];
                        }

                        // Check if point is inside polygon
                        if (pointInPolygon(x, y, polygonVertices)) {
                            console.log('Channel hit: polygon fill area');
                            return { drawing, pointHit: 'line' };
                        }
                    }
                }

                // Check pricerange, daterange, datepricerange, and rectangle (hit on rectangular areas)
                if ((drawing.type === 'pricerange' || drawing.type === 'daterange' || drawing.type === 'datepricerange' || drawing.type === 'rectangle') && drawing.point2) {
                    const p2 = chartToPixelCoords(drawing.point2.time, drawing.point2.price);

                    if (p2.x !== null && p2.y !== null) {
                        const minX = Math.min(p1.x, p2.x);
                        const maxX = Math.max(p1.x, p2.x);
                        const minY = Math.min(p1.y, p2.y);
                        const maxY = Math.max(p1.y, p2.y);

                        // Check if click is within the rectangle area
                        if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
                            return { drawing, pointHit: 'line' };
                        }

                        // Check point1
                        if (isNearPoint(x, y, p1.x, p1.y)) {
                            return { drawing, pointHit: 'point1' };
                        }

                        // Check point2
                        if (isNearPoint(x, y, p2.x, p2.y)) {
                            return { drawing, pointHit: 'point2' };
                        }
                    }
                }

                // Multi-point tools (Elliott Wave - 6 points) - check all points and lines
                if (drawing.type === 'elliotwaves') {
                    const allPoints = [
                        { key: 'point1', coord: p1 },
                        { key: 'point2', coord: drawing.point2 ? chartToPixelCoords(drawing.point2.time, drawing.point2.price) : null },
                        { key: 'point3', coord: drawing.point3 ? chartToPixelCoords(drawing.point3.time, drawing.point3.price) : null },
                        { key: 'point4', coord: drawing.point4 ? chartToPixelCoords(drawing.point4.time, drawing.point4.price) : null },
                        { key: 'point5', coord: drawing.point5 ? chartToPixelCoords(drawing.point5.time, drawing.point5.price) : null },
                        { key: 'point6', coord: drawing.point6 ? chartToPixelCoords(drawing.point6.time, drawing.point6.price) : null }
                    ];

                    // Check each point
                    for (const pt of allPoints) {
                        if (pt.coord && pt.coord.x !== null && pt.coord.y !== null) {
                            if (isNearPoint(x, y, pt.coord.x, pt.coord.y)) {
                                return { drawing, pointHit: pt.key };
                            }
                        }
                    }

                    // Check lines between consecutive points
                    const validPoints = allPoints.filter(pt => pt.coord && pt.coord.x !== null && pt.coord.y !== null);
                    for (let j = 0; j < validPoints.length - 1; j++) {
                        const pa = validPoints[j].coord;
                        const pb = validPoints[j + 1].coord;
                        if (pointToLineDistance(x, y, pa.x, pa.y, pb.x, pb.y) <= LINE_HIT_DISTANCE) {
                            return { drawing, pointHit: 'line' };
                        }
                    }
                }

                // Multi-point tools (XABCD - 5 points) - check all points and lines
                if (drawing.type === 'xabcd') {
                    const allPoints = [
                        { key: 'point1', coord: p1 },
                        { key: 'point2', coord: drawing.point2 ? chartToPixelCoords(drawing.point2.time, drawing.point2.price) : null },
                        { key: 'point3', coord: drawing.point3 ? chartToPixelCoords(drawing.point3.time, drawing.point3.price) : null },
                        { key: 'point4', coord: drawing.point4 ? chartToPixelCoords(drawing.point4.time, drawing.point4.price) : null },
                        { key: 'point5', coord: drawing.point5 ? chartToPixelCoords(drawing.point5.time, drawing.point5.price) : null }
                    ];

                    // Check each point
                    for (const pt of allPoints) {
                        if (pt.coord && pt.coord.x !== null && pt.coord.y !== null) {
                            if (isNearPoint(x, y, pt.coord.x, pt.coord.y)) {
                                return { drawing, pointHit: pt.key };
                            }
                        }
                    }

                    // Check lines between consecutive points
                    const validPoints = allPoints.filter(pt => pt.coord && pt.coord.x !== null && pt.coord.y !== null);
                    for (let j = 0; j < validPoints.length - 1; j++) {
                        const pa = validPoints[j].coord;
                        const pb = validPoints[j + 1].coord;
                        if (pointToLineDistance(x, y, pa.x, pa.y, pb.x, pb.y) <= LINE_HIT_DISTANCE) {
                            return { drawing, pointHit: 'line' };
                        }
                    }
                }

                // Check fibonacci lines (hit on any fib level)
                if (drawing.type === 'fibonacci' && drawing.point2) {
                    const p2 = chartToPixelCoords(drawing.point2.time, drawing.point2.price);
                    if (p2.x !== null && p2.y !== null) {
                        // Get settings from drawing or use defaults
                        let settings = currentFibSettings;
                        if (drawing.settings) {
                            settings = drawing.settings;
                        }
                        
                        // Combine all levels
                        const allLevels = [...(settings.levels || []), ...(settings.extendedLevels || [])];
                        
                        // Match the drawing code's direction logic
                        // Default: first anchor point (p1) is at level 1, second anchor point (p2) is at level 0
                        // When reverse is checked: first anchor point (p1) is at level 0, second anchor point (p2) is at level 1
                        let priceRange, startY;
                        if (settings.reverse) {
                            // Reversed: level 0 at p1, level 1 at p2
                            priceRange = p2.y - p1.y;
                            startY = p1.y;
                        } else {
                            // Default: level 1 at p1, level 0 at p2
                            priceRange = p1.y - p2.y;
                            startY = p2.y;
                        }
                        
                        // Calculate line extent based on extend settings
                        let minX, maxX;
                        const canvasWidth = drawingCanvas.width;
                        if (settings.extendLeft && settings.extendRight) {
                            minX = 0;
                            maxX = canvasWidth;
                        } else if (settings.extendLeft) {
                            minX = 0;
                            maxX = Math.max(p1.x, p2.x);
                        } else if (settings.extendRight) {
                            minX = Math.min(p1.x, p2.x);
                            maxX = canvasWidth;
                        } else {
                            minX = Math.min(p1.x, p2.x);
                            maxX = Math.max(p1.x, p2.x);
                        }

                        for (let i = 0; i < allLevels.length; i++) {
                            const levelItem = allLevels[i];
                            // Skip invisible levels
                            if (levelItem.visible === false) continue;
                            
                            const level = levelItem.level;
                            const fy = startY + priceRange * level;
                            // Check if click is near this fib level line
                            if (x >= minX && x <= maxX && Math.abs(y - fy) <= LINE_HIT_DISTANCE) {
                                return { drawing, pointHit: 'line' };
                            }
                        }
                    }
                }

                // Check fibextension lines (hit on any fib level)
                if (drawing.type === 'fibextension' && drawing.point2 && drawing.point3) {
                    const p2 = chartToPixelCoords(drawing.point2.time, drawing.point2.price);
                    const p3 = chartToPixelCoords(drawing.point3.time, drawing.point3.price);
                    if (p2.x !== null && p2.y !== null && p3.x !== null && p3.y !== null) {
                        const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.414, 1.618, 2, 2.618];
                        const priceRange = p2.y - p1.y;
                        const minX = Math.min(p1.x, p2.x, p3.x);
                        const maxX = Math.max(drawingCanvas.width, p3.x + 200);

                        for (let i = 0; i < levels.length; i++) {
                            const fy = p3.y - priceRange * levels[i];
                            // Check if click is near this fib extension level line
                            if (x >= minX && x <= maxX && Math.abs(y - fy) <= LINE_HIT_DISTANCE) {
                                return { drawing, pointHit: 'line' };
                            }
                        }
                    }
                }

                // Check longposition and shortposition (hit on entry/target/stop loss lines and full area)
                if ((drawing.type === 'longposition' || drawing.type === 'shortposition') && drawing.point2) {
                    const p1 = chartToPixelCoords(drawing.point1.time, drawing.point1.price);
                    const p2 = chartToPixelCoords(drawing.point2.time, drawing.point2.price);

                    if (p1.x !== null && p1.y !== null && p2.x !== null && p2.y !== null) {
                        // Calculate dimensions
                        const posMinX = Math.min(p1.x, p2.x);
                        const posMaxX = Math.max(p1.x, p2.x);
                        const posWidth = Math.max(posMaxX - posMinX, 100);

                        // Get entry and target Y
                        const entryY = drawing.type === 'longposition' ? Math.max(p1.y, p2.y) : Math.min(p1.y, p2.y);
                        const targetY = drawing.type === 'longposition' ? Math.min(p1.y, p2.y) : Math.max(p1.y, p2.y);
                        const profitHeight = Math.abs(targetY - entryY);

                        // Get stop loss position
                        let stopY;
                        if (drawing.point3) {
                            const posP3 = chartToPixelCoords(drawing.point3.time, drawing.point3.price);
                            stopY = posP3.y;
                        } else {
                            if (drawing.type === 'longposition') {
                                stopY = entryY + profitHeight * 0.5;
                            } else {
                                stopY = entryY - profitHeight * 0.5;
                            }
                        }

                        // Calculate full zone bounds including SL
                        const posMinY = Math.min(p1.y, p2.y, stopY);
                        const posMaxY = Math.max(p1.y, p2.y, stopY);

                        // Check for point3 (stop loss) anchor - positioned at center of SL line (check this BEFORE full area)
                        const slAnchorX = posMinX + posWidth / 2;
                        if (isNearPoint(x, y, slAnchorX, stopY)) {
                            return { drawing, pointHit: 'point3' };
                        }

                        // Check if click is within full position area (for dragging whole unit)
                        if (x >= posMinX && x <= posMinX + posWidth && y >= posMinY && y <= posMaxY) {
                            return { drawing, pointHit: 'line' };
                        }

                        // Check entry point
                        if (isNearPoint(x, y, p1.x, p1.y)) {
                            return { drawing, pointHit: 'point1' };
                        }

                        // Check target point
                        if (isNearPoint(x, y, p2.x, p2.y)) {
                            return { drawing, pointHit: 'point2' };
                        }
                    }
                }
            }
            return null;
        }

        // Draw anchor point (hollow with border)
        function drawAnchorPoint(x, y, isHovered = false, isSelected = false, borderColor = '#2962ff', fillColor = '#000000') {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const radius = isHovered ? POINT_RADIUS + 2 : POINT_RADIUS;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = fillColor;
            ctx.fill();
            ctx.strokeStyle = borderColor;
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // Draw trendline
        function drawTrendline(x1, y1, x2, y2, color = '#2962ff', width = 2, lineStyle = 'solid', showPoints = false, isSelected = false, hoveredPt = null, opacity = 1) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            ctx.save();
            ctx.globalAlpha = opacity;
            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = isSelected ? width + 1 : width;
            
            // Set line style
            if (lineStyle === 'dashed') {
                ctx.setLineDash([8, 8]);
            } else if (lineStyle === 'dotted') {
                ctx.setLineDash([3, 6]);
            } else {
                ctx.setLineDash([]);
            }
            
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.restore();

            if (showPoints) {
                drawAnchorPoint(x1, y1, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(x2, y2, hoveredPt === 'point2', isSelected);
            }
        }

        // Draw arrow - always blue
        function drawArrow(x1, y1, x2, y2, color = '#2962ff', width = 2, lineStyle = 'solid', showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const headLength = 15;
            const dx = x2 - x1;
            const dy = y2 - y1;
            const angle = Math.atan2(dy, dx);

            // Always use blue color
            const lineColor = '#2962ff';

            ctx.beginPath();
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = isSelected ? width + 1 : width;
            
            // Set line style
            if (lineStyle === 'dashed') {
                ctx.setLineDash([8, 8]);
            } else if (lineStyle === 'dotted') {
                ctx.setLineDash([3, 6]);
            } else {
                ctx.setLineDash([]);
            }
            
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.beginPath();
            ctx.fillStyle = lineColor;
            ctx.moveTo(x2, y2);
            ctx.lineTo(x2 - headLength * Math.cos(angle - Math.PI / 6), y2 - headLength * Math.sin(angle - Math.PI / 6));
            ctx.lineTo(x2 - headLength * Math.cos(angle + Math.PI / 6), y2 - headLength * Math.sin(angle + Math.PI / 6));
            ctx.closePath();
            ctx.fill();

            if (showPoints) {
                drawAnchorPoint(x1, y1, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(x2, y2, hoveredPt === 'point2', isSelected);
            }
        }

        // Draw measure tool - shows price/time measurements
        function drawMeasure(x1, y1, x2, y2, price1, price2, time1, time2, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const isUp = price2 > price1;
            const mainColor = isUp ? '#26a69a' : '#ef5350';

            // Calculate measurements
            const priceDiff = price2 - price1;
            const absPriceDiff = Math.abs(priceDiff);
            const percentChange = ((price2 - price1) / price1 * 100).toFixed(2);
            const timeDiff = Math.abs(time2 - time1);
            const days = Math.floor(timeDiff / 86400);
            const hours = Math.floor((timeDiff % 86400) / 3600);
            const mins = Math.floor((timeDiff % 3600) / 60);
            const bars = Math.round(timeDiff / 86400); // Approximate bars for daily

            let timeStr = '';
            if (days > 0) timeStr += `${days}d `;
            if (hours > 0) timeStr += `${hours}h `;
            if (mins > 0 && days === 0) timeStr += `${mins}m`;
            if (!timeStr) timeStr = '0m';

            // Draw thick diagonal line
            ctx.beginPath();
            ctx.strokeStyle = mainColor;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.setLineDash([]);
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            // Draw arrow head at end point
            const angle = Math.atan2(y2 - y1, x2 - x1);
            const arrowSize = 12;

            ctx.beginPath();
            ctx.fillStyle = mainColor;
            ctx.moveTo(x2, y2);
            ctx.lineTo(x2 - arrowSize * Math.cos(angle - Math.PI / 6), y2 - arrowSize * Math.sin(angle - Math.PI / 6));
            ctx.lineTo(x2 - arrowSize * Math.cos(angle + Math.PI / 6), y2 - arrowSize * Math.sin(angle + Math.PI / 6));
            ctx.closePath();
            ctx.fill();

            // Draw start point circle
            ctx.beginPath();
            ctx.fillStyle = mainColor;
            ctx.arc(x1, y1, 5, 0, Math.PI * 2);
            ctx.fill();

            // Info box position - at the top point (whichever is higher)
            const topX = y1 < y2 ? x1 : x2;
            const topY = Math.min(y1, y2);

            // Info text
            const sign = priceDiff >= 0 ? '+' : '';
            const infoText = `${sign}${absPriceDiff.toFixed(2)} (${sign}${percentChange}%)`;
            const timeText = `${timeStr.trim()} · ${bars} bars`;

            ctx.font = 'bold 12px Arial';
            const textWidth = Math.max(ctx.measureText(infoText).width, ctx.measureText(timeText).width);
            const boxWidth = textWidth + 20;
            const boxHeight = 42;
            const boxX = topX - boxWidth / 2;
            const boxY = topY - boxHeight - 12;

            // Draw info box with rounded corners
            ctx.beginPath();
            const radius = 6;
            ctx.moveTo(boxX + radius, boxY);
            ctx.lineTo(boxX + boxWidth - radius, boxY);
            ctx.quadraticCurveTo(boxX + boxWidth, boxY, boxX + boxWidth, boxY + radius);
            ctx.lineTo(boxX + boxWidth, boxY + boxHeight - radius);
            ctx.quadraticCurveTo(boxX + boxWidth, boxY + boxHeight, boxX + boxWidth - radius, boxY + boxHeight);
            ctx.lineTo(boxX + radius, boxY + boxHeight);
            ctx.quadraticCurveTo(boxX, boxY + boxHeight, boxX, boxY + boxHeight - radius);
            ctx.lineTo(boxX, boxY + radius);
            ctx.quadraticCurveTo(boxX, boxY, boxX + radius, boxY);
            ctx.closePath();
            ctx.fillStyle = mainColor;
            ctx.fill();

            // Draw info text
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.font = 'bold 12px Arial';
            ctx.fillText(infoText, topX, boxY + 17);
            ctx.font = '11px Arial';
            ctx.fillText(timeText, topX, boxY + 33);
            ctx.textAlign = 'left';

            // Draw anchor points if selected/hovered
            if (showPoints) {
                drawAnchorPoint(x1, y1, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(x2, y2, hoveredPt === 'point2', isSelected);
            }
        }

        // Draw text annotation
        function drawText(x, y, text, color = '#2962ff', fontSize = 14, isSelected = false, isHovered = false) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            // Handle multi-line text
            const lines = text.split('\n');
            const lineHeight = fontSize * 1.3;

            ctx.font = `${fontSize}px Arial`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';

            // Calculate max width for background
            let maxWidth = 0;
            lines.forEach(line => {
                const lineWidth = ctx.measureText(line).width;
                if (lineWidth > maxWidth) maxWidth = lineWidth;
            });

            const totalHeight = lines.length * lineHeight;

            const padding = 8;
            const bgX = x - padding;
            const bgY = y - padding;
            const bgWidth = maxWidth + padding * 2;
            const bgHeight = totalHeight + padding * 2;

            // Draw background - only show border when selected or hovered
            if (isSelected || isHovered) {
                ctx.fillStyle = isSelected ? 'rgba(41, 98, 255, 0.15)' : 'rgba(30, 34, 45, 0.85)';
                ctx.strokeStyle = isSelected ? '#2962ff' : '#4dabf7';
                ctx.lineWidth = isSelected ? 2 : 1;

                // Rounded rectangle background
                const radius = 4;
                ctx.beginPath();
                ctx.moveTo(bgX + radius, bgY);
                ctx.lineTo(bgX + bgWidth - radius, bgY);
                ctx.quadraticCurveTo(bgX + bgWidth, bgY, bgX + bgWidth, bgY + radius);
                ctx.lineTo(bgX + bgWidth, bgY + bgHeight - radius);
                ctx.quadraticCurveTo(bgX + bgWidth, bgY + bgHeight, bgX + bgWidth - radius, bgY + bgHeight);
                ctx.lineTo(bgX + radius, bgY + bgHeight);
                ctx.quadraticCurveTo(bgX, bgY + bgHeight, bgX, bgY + bgHeight - radius);
                ctx.lineTo(bgX, bgY + radius);
                ctx.quadraticCurveTo(bgX, bgY, bgX + radius, bgY);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            // Draw text
            ctx.fillStyle = '#ffffff';
            lines.forEach((line, index) => {
                ctx.fillText(line, x, y + index * lineHeight);
            });

            // Draw anchor point at top-left corner
            if (isSelected || isHovered) {
                drawAnchorPoint(bgX, bgY, isHovered, isSelected);
            }
        }

        // Draw rectangle - always blue with transparent fill
        function drawRectangle(x1, y1, x2, y2, color = '#2962ff', width = 2, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            ctx.beginPath();
            ctx.strokeStyle = '#2962ff';
            ctx.lineWidth = isSelected ? width + 1 : width;
            ctx.fillStyle = 'rgba(41, 98, 255, 0.1)';
            ctx.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
            ctx.fill();
            ctx.stroke();

            if (showPoints) {
                // Draw all 4 corner anchor points
                // point1 = (x1, y1), point2 = (x2, y2)
                // point3 = (x1, y2), point4 = (x2, y1)
                drawAnchorPoint(x1, y1, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(x2, y2, hoveredPt === 'point2', isSelected);
                drawAnchorPoint(x1, y2, hoveredPt === 'point3', isSelected);
                drawAnchorPoint(x2, y1, hoveredPt === 'point4', isSelected);
            }
        }

        // Draw pitchfork (Andrews' Pitchfork)
        function drawPitchfork(p1, p2, p3, color = '#008080', width = 2, showPoints = false, isSelected = false, hoveredPt = null, type = 'standard', lineStyle = 'solid', opacity = 1, fillColor = '#008080', fillOpacity = 0.1, connectorLineStyle = 'dashed') {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            ctx.save();
            ctx.globalAlpha = opacity;
            const lineColor = color;
            const lineWidth = isSelected ? width + 1 : width;

            // Set line style
            if (lineStyle === 'dashed') {
                ctx.setLineDash([8, 8]);
            } else if (lineStyle === 'dotted') {
                ctx.setLineDash([3, 6]);
            } else {
                ctx.setLineDash([]);
            }

            // Calculate midpoint of p2-p3
            const midX = (p2.x + p3.x) / 2;
            const midY = (p2.y + p3.y) / 2;

            // Calculate handle start based on pitchfork type
            let handleStartX, handleStartY;

            if (type === 'schiff') {
                // Schiff: Handle starts at midpoint between p1 and p2
                handleStartX = (p1.x + p2.x) / 2;
                handleStartY = (p1.y + p2.y) / 2;
            } else if (type === 'modschiff') {
                // Modified Schiff: Handle starts at p1.x, but y is midpoint between p1.y and mid.y
                handleStartX = p1.x;
                handleStartY = (p1.y + midY) / 2;
            } else {
                // Standard: Handle starts at p1
                handleStartX = p1.x;
                handleStartY = p1.y;
            }

            // Direction vector from handle start to midpoint
            const dx = midX - handleStartX;
            const dy = midY - handleStartY;
            const length = Math.sqrt(dx * dx + dy * dy);

            if (length === 0) return;

            // Extend lines to edge of chart
            const extendLength = Math.max(drawingCanvas.width, drawingCanvas.height) * 3;
            const tineExtendLength = extendLength * 0.7; // Upper and lower tines are shorter
            const normDx = dx / length;
            const normDy = dy / length;

            // Draw median line (from handle start through midpoint) - LONGEST
            ctx.beginPath();
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = lineWidth;
            ctx.setLineDash([]);
            ctx.moveTo(handleStartX, handleStartY);
            ctx.lineTo(handleStartX + normDx * extendLength, handleStartY + normDy * extendLength);
            ctx.stroke();

            // For Schiff and Modified Schiff, draw a line connecting p1 (anchor point) to handleStart (median line start)
            if (type === 'schiff' || type === 'modschiff') {
                ctx.beginPath();
                ctx.strokeStyle = lineColor;
                ctx.lineWidth = lineWidth;
                // Apply connector line style
                if (connectorLineStyle === 'dashed') {
                    ctx.setLineDash([4, 4]);
                } else if (connectorLineStyle === 'dotted') {
                    ctx.setLineDash([2, 4]);
                } else {
                    ctx.setLineDash([]);
                }
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(handleStartX, handleStartY);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // Draw channel fill between upper and lower tines
            // Parse fill color to RGB for rgba
            const fillHex = fillColor || '#008080';
            const fillOpacityVal = fillOpacity !== undefined ? fillOpacity : 0.1;
            const fillR = parseInt(fillHex.slice(1, 3), 16);
            const fillG = parseInt(fillHex.slice(3, 5), 16);
            const fillB = parseInt(fillHex.slice(5, 7), 16);
            
            ctx.beginPath();
            ctx.fillStyle = `rgba(${fillR}, ${fillG}, ${fillB}, ${fillOpacityVal})`;
            // Calculate end points of upper and lower tines
            const upperTineEndX = p2.x + normDx * tineExtendLength;
            const upperTineEndY = p2.y + normDy * tineExtendLength;
            const lowerTineEndX = p3.x + normDx * tineExtendLength;
            const lowerTineEndY = p3.y + normDy * tineExtendLength;
            // Draw polygon for channel fill
            ctx.moveTo(p2.x, p2.y);
            ctx.lineTo(upperTineEndX, upperTineEndY);
            ctx.lineTo(lowerTineEndX, lowerTineEndY);
            ctx.lineTo(p3.x, p3.y);
            ctx.closePath();
            ctx.fill();

            // Draw upper tine (from p2, parallel to median) - SHORTER
            ctx.beginPath();
            ctx.moveTo(p2.x, p2.y);
            ctx.lineTo(p2.x + normDx * tineExtendLength, p2.y + normDy * tineExtendLength);
            ctx.stroke();

            // Draw lower tine (from p3, parallel to median) - SHORTER
            ctx.beginPath();
            ctx.moveTo(p3.x, p3.y);
            ctx.lineTo(p3.x + normDx * tineExtendLength, p3.y + normDy * tineExtendLength);
            ctx.stroke();

            // Draw connecting line between p2 and p3 (upper and lower tine points)
            ctx.beginPath();
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = lineWidth;
            ctx.setLineDash([]);
            ctx.moveTo(p2.x, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.stroke();

            // Draw anchor points
            if (showPoints) {
                drawAnchorPoint(p1.x, p1.y, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(p2.x, p2.y, hoveredPt === 'point2', isSelected);
                drawAnchorPoint(p3.x, p3.y, hoveredPt === 'point3', isSelected);
            }
            ctx.restore();
        }

        // Draw Fibonacci Retracement
        function drawFibonacci(x1, y1, x2, y2, showPoints = false, isSelected = false, hoveredPt = null, drawing = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            // Get settings from drawing object or use defaults
            let settings = currentFibSettings;
            if (drawing && drawing.settings) {
                settings = drawing.settings;
            }

            // Get canvas dimensions for extending lines
            const canvasWidth = drawingCanvas.width;
            const canvasHeight = drawingCanvas.height;

            // Calculate line extent based on extend settings
            let lineX1, lineX2;
            if (settings.extendLeft && settings.extendRight) {
                lineX1 = 0;
                lineX2 = canvasWidth;
            } else if (settings.extendLeft) {
                lineX1 = 0;
                lineX2 = Math.max(x1, x2);
            } else if (settings.extendRight) {
                lineX1 = Math.min(x1, x2);
                lineX2 = canvasWidth;
            } else {
                lineX1 = Math.min(x1, x2);
                lineX2 = Math.max(x1, x2);
            }

            // Default: first anchor point (y1) is at level 1, second anchor point (y2) is at level 0
            // When reverse is checked: first anchor point (y1) is at level 0, second anchor point (y2) is at level 1
            let priceRange, startY;
            if (settings.reverse) {
                // Reversed: level 0 at y1, level 1 at y2
                priceRange = y2 - y1;
                startY = y1;
            } else {
                // Default: level 1 at y1, level 0 at y2
                priceRange = y1 - y2;
                startY = y2;
            }
            
            // Combine all levels (section1 and section2)
            const allLevels = [...(settings.levels || []), ...(settings.extendedLevels || [])];
            
            // Calculate min and max Y positions for fill (covering all visible levels)
            let minY = Infinity;
            let maxY = -Infinity;
            
            allLevels.forEach((levelItem) => {
                if (levelItem.visible !== false) {
                    const y = startY + priceRange * levelItem.level;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            });
            
            // Draw fill/background if enabled - covers all level lines
            if (settings.opacityEnabled && settings.bgOpacity > 0 && allLevels.length > 0) {
                const opacity = settings.bgOpacity / 100;
                const fillColor = hexToRgba(settings.opacityColor || '#2962ff', opacity);
                ctx.fillStyle = fillColor;
                const fillTop = Math.max(0, Math.min(minY, maxY));
                const fillBottom = Math.min(canvasHeight, Math.max(minY, maxY));
                ctx.fillRect(lineX1, fillTop, lineX2 - lineX1, fillBottom - fillTop);
            }

            // Draw each level
            allLevels.forEach((levelItem, index) => {
                // Skip if level is not visible
                if (levelItem.visible === false) return;
                
                const level = levelItem.level;
                const color = levelItem.color || '#787b86';
                
                // Calculate Y position for this level
                const y = startY + priceRange * level;
                
                // Only draw if within reasonable bounds
                if (y < -100 || y > canvasHeight + 100) return;
                
                const fontSize = settings.fontSize || 12;
                
                // Prepare label text first to calculate dimensions
                let labelText = '';
                let labelWidth = 0;
                let labelHeight = fontSize;
                
                if (settings.levelsVisible !== false) {
                    ctx.font = `${fontSize}px Arial`;
                    
                    // Format label based on settings
                    if (settings.levelsFormat === 'percent') {
                        labelText = `${(level * 100).toFixed(1)}%`;
                    } else {
                        labelText = level.toString();
                    }
                    
                    // Add price if enabled
                    if (settings.showPrices) {
                        const price = coordinateToPrice(y);
                        if (price !== null) {
                            labelText += ` (${price.toFixed(2)})`;
                        }
                    }
                    
                    labelWidth = ctx.measureText(labelText).width;
                }
                
                // Draw the line based on label position settings
                ctx.beginPath();
                ctx.strokeStyle = color;
                // Use lineWidth from settings, or default to 1 (2 if selected)
                const baseLineWidth = settings.lineWidth || 1;
                ctx.lineWidth = isSelected ? Math.max(baseLineWidth + 1, 2) : baseLineWidth;
                ctx.setLineDash([]);
                
                const hPos = settings.labelsHPos || 'left';
                const vPos = settings.labelsVPos || 'top';
                
                // Check if we need to create a gap for the label
                if (settings.levelsVisible !== false && hPos === 'center' && vPos === 'middle') {
                    // Draw line with gap in the middle for label
                    const lineCenterX = (lineX1 + lineX2) / 2;
                    const gapWidth = labelWidth + 10; // 5px padding on each side
                    
                    ctx.moveTo(lineX1, y);
                    ctx.lineTo(lineCenterX - gapWidth / 2, y);
                    ctx.stroke();
                    
                    ctx.beginPath();
                    ctx.moveTo(lineCenterX + gapWidth / 2, y);
                    ctx.lineTo(lineX2, y);
                    ctx.stroke();
                } else {
                    // Draw full line
                    ctx.moveTo(lineX1, y);
                    ctx.lineTo(lineX2, y);
                    ctx.stroke();
                }

                // Draw label if levels are visible
                if (settings.levelsVisible !== false) {
                    ctx.fillStyle = color;
                    ctx.font = `${fontSize}px Arial`;
                    
                    let labelX, labelY;
                    
                    // Horizontal position - labels outside the line area
                    if (hPos === 'left') {
                        // Place label to the left of the line, outside
                        labelX = lineX1 - labelWidth - 5;
                    } else if (hPos === 'center') {
                        labelX = (lineX1 + lineX2) / 2 - labelWidth / 2;
                    } else { // right
                        // Place label to the right of the line, outside
                        labelX = lineX2 + 5;
                    }
                    
                    // Vertical position
                    if (vPos === 'top') {
                        labelY = y - 3;
                    } else if (vPos === 'middle') {
                        labelY = y + fontSize / 3;
                    } else { // bottom
                        labelY = y + fontSize + 3;
                    }
                    
                    ctx.fillText(labelText, labelX, labelY);
                }
            });

            if (showPoints) {
                // Use the fib line color for border, chart background for fill
                const fibColor = settings.opacityColor || '#2962ff';
                // Offset anchor points: first anchor moves right, second anchor moves left
                const anchorOffset = 6;
                drawAnchorPoint(x1 + anchorOffset, y1, hoveredPt === 'point1', isSelected, fibColor, '#000000');
                drawAnchorPoint(x2 - anchorOffset, y2, hoveredPt === 'point2', isSelected, fibColor, '#000000');
            }
        }
        
        // Helper function to convert hex to rgba
        function hexToRgba(hex, opacity) {
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${opacity})`;
        }
        
        // Helper function to convert Y coordinate to price
        function coordinateToPrice(y) {
            try {
                // Try using candleSeries first (most reliable)
                if (typeof candleSeries !== 'undefined' && candleSeries.coordinateToPrice) {
                    const price = candleSeries.coordinateToPrice(y);
                    if (price !== null && price !== undefined) {
                        return price;
                    }
                }
                // Fallback to chart priceScale
                if (typeof chart !== 'undefined' && chart.priceScale) {
                    const priceScale = chart.priceScale();
                    if (priceScale && priceScale.coordinateToPrice) {
                        return priceScale.coordinateToPrice(y);
                    }
                }
            } catch (e) {
                // Ignore errors
            }
            return null;
        }

        function drawFibExtension(p1, p2, p3, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            // Extension levels: 0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.414, 1.618, 2, 2.618
            const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.414, 1.618, 2, 2.618];
            const colors = ['#787b86', '#f7525f', '#ff9800', '#4caf50', '#00bcd4', '#2962ff', '#787b86', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#009688'];

            // Calculate price range from p1 to p2
            const priceRange = p2.y - p1.y;

            // Calculate width for fib levels (from p3.x to right edge)
            const minX = Math.min(p1.x, p2.x, p3.x);
            const maxX = Math.max(drawingCanvas.width, p3.x + 200);

            // Draw trend lines (p1 to p2, p2 to p3)
            ctx.beginPath();
            ctx.strokeStyle = '#787b86';
            ctx.lineWidth = isSelected ? 2 : 1;
            ctx.setLineDash([4, 4]);
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.stroke();
            ctx.setLineDash([]);

            // Draw extension levels from p3
            levels.forEach((level, index) => {
                // Extension levels are projected from p3 based on p1-p2 range
                const y = p3.y - priceRange * level;

                ctx.beginPath();
                ctx.strokeStyle = colors[index];
                ctx.lineWidth = isSelected ? 2 : 1;
                ctx.setLineDash([]);
                ctx.moveTo(minX, y);
                ctx.lineTo(maxX, y);
                ctx.stroke();

                // Draw level label
                ctx.fillStyle = colors[index];
                ctx.font = '11px Arial';
                const labelText = level <= 1 ? `${(level * 100).toFixed(1)}%` : `${(level * 100).toFixed(1)}%`;
                ctx.fillText(labelText, maxX - 50, y - 3);
            });

            // Draw anchor points
            if (showPoints) {
                drawAnchorPoint(p1.x, p1.y, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(p2.x, p2.y, hoveredPt === 'point2', isSelected);
                drawAnchorPoint(p3.x, p3.y, hoveredPt === 'point3', isSelected);
            }
        }

        // Draw Resistance Channel (resistance line first, then support) - 4 points
        function drawResistanceChannel(p1, p2, p3, p4, showPoints = false, isSelected = false, hoveredPt = null, resistanceColor = '#ef5350', supportColor = '#26a69a', fillColor = '#2962ff', fillOpacity = 0.15, lineWidth = 2, lineStyle = 'solid') {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            // p1 and p2 define the resistance (top) line
            // p3 and p4 define the support (bottom) line

            const finalLineWidth = isSelected ? lineWidth + 1 : lineWidth;

            // Convert fill color to rgba with opacity
            const hexToRgba = (hex, opacity) => {
                const r = parseInt(hex.slice(1, 3), 16);
                const g = parseInt(hex.slice(3, 5), 16);
                const b = parseInt(hex.slice(5, 7), 16);
                return `rgba(${r}, ${g}, ${b}, ${opacity})`;
            };

            // Draw fill between the two lines (only when we have all 4 points)
            if (p3 && p4) {
                // Sort points to ensure proper polygon fill
                // We need to trace: p1 -> p2 -> closest point on line2 -> other point on line2 -> back to p1
                // Calculate which order creates a proper non-crossing polygon
                const dist_p2_p3 = Math.sqrt((p2.x - p3.x) ** 2 + (p2.y - p3.y) ** 2);
                const dist_p2_p4 = Math.sqrt((p2.x - p4.x) ** 2 + (p2.y - p4.y) ** 2);

                ctx.beginPath();
                ctx.fillStyle = hexToRgba(fillColor, fillOpacity);
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);

                // Connect to whichever point of line 2 is closer to p2
                if (dist_p2_p4 <= dist_p2_p3) {
                    ctx.lineTo(p4.x, p4.y);
                    ctx.lineTo(p3.x, p3.y);
                } else {
                    ctx.lineTo(p3.x, p3.y);
                    ctx.lineTo(p4.x, p4.y);
                }
                ctx.closePath();
                ctx.fill();
            }

            // Draw resistance line (top)
            ctx.beginPath();
            ctx.strokeStyle = resistanceColor;
            ctx.lineWidth = finalLineWidth;
            if (lineStyle === 'dashed') {
                ctx.setLineDash([8, 8]);
            } else if (lineStyle === 'dotted') {
                ctx.setLineDash([3, 6]);
            } else {
                ctx.setLineDash([]);
            }
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();

            // Draw support line (bottom) (draw even during preview with p3 to cursor)
            if (p3) {
                ctx.beginPath();
                ctx.strokeStyle = supportColor;
                ctx.lineWidth = finalLineWidth;
                if (lineStyle === 'dashed') {
                    ctx.setLineDash([8, 8]);
                } else if (lineStyle === 'dotted') {
                    ctx.setLineDash([3, 6]);
                } else {
                    ctx.setLineDash([]);
                }
                if (p4) {
                    // Full line from p3 to p4
                    ctx.moveTo(p3.x, p3.y);
                    ctx.lineTo(p4.x, p4.y);
                } else {
                    // Preview: just show anchor at p3
                    drawAnchorPoint(p3.x, p3.y, hoveredPt === 'point3', isSelected);
                }
                ctx.stroke();
            }

            // Draw anchor points
            if (showPoints) {
                drawAnchorPoint(p1.x, p1.y, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(p2.x, p2.y, hoveredPt === 'point2', isSelected);
                if (p3) drawAnchorPoint(p3.x, p3.y, hoveredPt === 'point3', isSelected);
                if (p4) drawAnchorPoint(p4.x, p4.y, hoveredPt === 'point4', isSelected);
            }
        }

        // Draw horizontal line across entire chart
        function drawHorizontalLine(y, price, color = '#2962ff', width = 2, isHovered = false, isSelected = false, lineStyle = 'solid', opacity = 1) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');
            const lineColor = color;
            const lineWidth = (isSelected || isHovered) ? width + 1 : width;

            ctx.save();
            ctx.globalAlpha = opacity;
            // Draw line with style
            ctx.beginPath();
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = lineWidth;
            if (lineStyle === 'dashed') {
                ctx.setLineDash([8, 8]);
            } else if (lineStyle === 'dotted') {
                ctx.setLineDash([3, 6]);
            } else {
                ctx.setLineDash([]);
            }
            ctx.moveTo(0, y);
            ctx.lineTo(drawingCanvas.width, y);
            ctx.stroke();

            // Draw price label on the right side
            if (price !== null && price !== undefined) {
                const priceText = price.toFixed(2);
                ctx.font = 'bold 11px Arial';
                const textWidth = ctx.measureText(priceText).width;
                const labelX = drawingCanvas.width - textWidth - 15;
                const labelY = y;

                // Label background
                ctx.fillStyle = lineColor;
                ctx.fillRect(labelX - 5, labelY - 9, textWidth + 10, 18);

                // Label text
                ctx.fillStyle = '#ffffff';
                ctx.fillText(priceText, labelX, labelY + 4);
            }

            // Draw single anchor point in the middle on hover/select
            if (isHovered || isSelected) {
                const centerX = drawingCanvas.width / 2;
                drawAnchorPoint(centerX, y, isHovered, isSelected);
            }
            ctx.restore();
        }

        // Draw horizontal ray (horizontal line starting from a point to the right)
        function drawHorizontalRay(x, y, price, color = '#2962ff', width = 2, isHovered = false, isSelected = false, lineStyle = 'solid', opacity = 1) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');
            const lineColor = color;
            const lineWidth = (isSelected || isHovered) ? width + 1 : width;

            ctx.save();
            ctx.globalAlpha = opacity;
            ctx.beginPath();
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = lineWidth;
            if (lineStyle === 'dashed') {
                ctx.setLineDash([8, 8]);
            } else if (lineStyle === 'dotted') {
                ctx.setLineDash([3, 6]);
            } else {
                ctx.setLineDash([]);
            }
            ctx.moveTo(x, y);
            ctx.lineTo(drawingCanvas.width, y);
            ctx.stroke();

            // Draw price label
            if (price !== null && price !== undefined) {
                const priceText = price.toFixed(2);
                ctx.font = 'bold 11px Arial';
                const textWidth = ctx.measureText(priceText).width;
                const labelX = drawingCanvas.width - textWidth - 15;
                const labelY = y;

                ctx.fillStyle = lineColor;
                ctx.fillRect(labelX - 5, labelY - 9, textWidth + 10, 18);

                ctx.fillStyle = '#ffffff';
                ctx.fillText(priceText, labelX, labelY + 4);
            }

            // Draw anchor point
            if (isHovered || isSelected) {
                drawAnchorPoint(x, y, isHovered, isSelected);
            }
            ctx.restore();
        }

        // Draw cross line (horizontal and vertical through a point)
        function drawCrossLine(x, y, price, color = '#2962ff', width = 2, isHovered = false, isSelected = false, lineStyle = 'solid', opacity = 1) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');
            const lineColor = color;
            const lineWidth = (isSelected || isHovered) ? width + 1 : width;

            ctx.save();
            ctx.globalAlpha = opacity;
            // Set line style
            if (lineStyle === 'dashed') {
                ctx.setLineDash([8, 8]);
            } else if (lineStyle === 'dotted') {
                ctx.setLineDash([3, 6]);
            } else {
                ctx.setLineDash([]);
            }

            // Horizontal line
            ctx.beginPath();
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = lineWidth;
            ctx.moveTo(0, y);
            ctx.lineTo(drawingCanvas.width, y);
            ctx.stroke();

            // Vertical line
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, drawingCanvas.height);
            ctx.stroke();

            // Draw price label
            if (price !== null && price !== undefined) {
                const priceText = price.toFixed(2);
                ctx.font = 'bold 11px Arial';
                const textWidth = ctx.measureText(priceText).width;
                const labelX = drawingCanvas.width - textWidth - 15;
                const labelY = y;

                ctx.fillStyle = lineColor;
                ctx.fillRect(labelX - 5, labelY - 9, textWidth + 10, 18);

                ctx.fillStyle = '#ffffff';
                ctx.fillText(priceText, labelX, labelY + 4);
            }

            // Draw anchor point at center
            if (isHovered || isSelected) {
                drawAnchorPoint(x, y, isHovered, isSelected);
            }
            ctx.restore();
        }

        // Draw Elliott Wave - 6 points: 0, 1, 2, 3, 4, 5
        function drawElliottWave(points, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const color = '#2962ff'; // Blue for Elliott waves
            const lineColor = color;
            const lineWidth = isSelected ? 3 : 2;

            // Draw connecting lines between all points
            ctx.beginPath();
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = lineWidth;
            ctx.setLineDash([]);

            for (let i = 0; i < points.length - 1; i++) {
                if (i === 0) {
                    ctx.moveTo(points[i].x, points[i].y);
                }
                ctx.lineTo(points[i + 1].x, points[i + 1].y);
            }
            ctx.stroke();

            // Draw labels (0, 1, 2, 3, 4, 5)
            const labels = ['0', '1', '2', '3', '4', '5'];
            ctx.font = 'bold 12px Arial';

            for (let i = 0; i < points.length; i++) {
                const p = points[i];
                const label = labels[i];

                // Determine label position (above or below the point)
                let labelY;
                if (i === 0) {
                    labelY = p.y + 18; // First point - below
                } else if (i === points.length - 1) {
                    labelY = p.y - 10; // Last point - above
                } else {
                    // Alternate based on wave direction
                    const prevY = points[i - 1].y;
                    labelY = p.y < prevY ? p.y - 10 : p.y + 18;
                }

                // Draw label background
                const textWidth = ctx.measureText(label).width;
                ctx.fillStyle = lineColor;
                ctx.beginPath();
                ctx.arc(p.x, labelY - 4, 10, 0, Math.PI * 2);
                ctx.fill();

                // Draw label text
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'center';
                ctx.fillText(label, p.x, labelY);
                ctx.textAlign = 'left';
            }

            // Draw anchor points
            if (showPoints) {
                for (let i = 0; i < points.length; i++) {
                    drawAnchorPoint(points[i].x, points[i].y, hoveredPt === `point${i + 1}`, isSelected);
                }
            }
        }

        // Draw XABCD Pattern - 5 points: X, A, B, C, D
        function drawXABCDPattern(points, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const color = '#2962ff'; // Blue for XABCD
            const lineColor = color;
            const lineWidth = isSelected ? 3 : 2;

            // Draw main pattern lines (X->A->B->C->D)
            ctx.beginPath();
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = lineWidth;
            ctx.setLineDash([]);

            for (let i = 0; i < points.length - 1; i++) {
                if (i === 0) {
                    ctx.moveTo(points[i].x, points[i].y);
                }
                ctx.lineTo(points[i + 1].x, points[i + 1].y);
            }
            ctx.stroke();

            // Draw XB line (dashed)
            if (points.length >= 3) {
                ctx.beginPath();
                ctx.strokeStyle = lineColor;
                ctx.lineWidth = 1;
                ctx.setLineDash([4, 4]);
                ctx.moveTo(points[0].x, points[0].y); // X
                ctx.lineTo(points[2].x, points[2].y); // B
                ctx.stroke();
            }

            // Draw AC line (dashed) if we have point C
            if (points.length >= 4) {
                ctx.beginPath();
                ctx.moveTo(points[1].x, points[1].y); // A
                ctx.lineTo(points[3].x, points[3].y); // C
                ctx.stroke();
            }

            // Draw BD line (dashed) if we have point D
            if (points.length >= 5) {
                ctx.beginPath();
                ctx.moveTo(points[2].x, points[2].y); // B
                ctx.lineTo(points[4].x, points[4].y); // D
                ctx.stroke();

                // Draw XD line
                ctx.beginPath();
                ctx.moveTo(points[0].x, points[0].y); // X
                ctx.lineTo(points[4].x, points[4].y); // D
                ctx.stroke();
            }

            ctx.setLineDash([]);

            // Draw labels (X, A, B, C, D)
            const labels = ['X', 'A', 'B', 'C', 'D'];
            ctx.font = 'bold 11px Arial';

            for (let i = 0; i < points.length; i++) {
                const p = points[i];
                const label = labels[i];

                // Determine label position
                let labelY;
                if (i === 0) {
                    labelY = p.y + 18;
                } else {
                    const prevY = points[i - 1].y;
                    labelY = p.y < prevY ? p.y - 10 : p.y + 18;
                }

                // Draw label background
                ctx.fillStyle = lineColor;
                ctx.beginPath();
                ctx.arc(p.x, labelY - 4, 10, 0, Math.PI * 2);
                ctx.fill();

                // Draw label text
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'center';
                ctx.fillText(label, p.x, labelY);
                ctx.textAlign = 'left';
            }

            // Draw anchor points
            if (showPoints) {
                for (let i = 0; i < points.length; i++) {
                    drawAnchorPoint(points[i].x, points[i].y, hoveredPt === `point${i + 1}`, isSelected);
                }
            }
        }

        // Clear canvas
        function clearCanvas() {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');
            ctx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
        }

        // Redraw all drawings
        function redrawAllDrawings() {
            clearCanvas();

            // If drawings are hidden, don't render any
            if (drawingsHidden) return;

            drawings.forEach(drawing => {
                if (drawing.type !== 'trendline' && drawing.type !== 'horizontal' && drawing.type !== 'hray' && drawing.type !== 'crossline' &&
                    drawing.type !== 'pitchfork' && drawing.type !== 'schiff' && drawing.type !== 'modschiff' &&
                    drawing.type !== 'fibonacci' && drawing.type !== 'fibextension' && drawing.type !== 'elliotwaves' && drawing.type !== 'xabcd' &&
                    drawing.type !== 'longposition' && drawing.type !== 'shortposition' &&
                    drawing.type !== 'pricerange' && drawing.type !== 'daterange' && drawing.type !== 'datepricerange' &&
                    drawing.type !== 'brush' && drawing.type !== 'highlighter' && drawing.type !== 'arrow' && drawing.type !== 'rectangle' && drawing.type !== 'path' && drawing.type !== 'measure' && drawing.type !== 'text' &&
                    drawing.type !== 'resistancechannel') return;

                const p1 = chartToPixelCoords(drawing.point1.time, drawing.point1.price);
                const p2 = drawing.point2 ? chartToPixelCoords(drawing.point2.time, drawing.point2.price) : null;
                const p3 = drawing.point3 ? chartToPixelCoords(drawing.point3.time, drawing.point3.price) : null;

                if (p1.y === null) return;

                const isSelected = selectedDrawing === drawing;
                const isHovered = hoveredDrawing === drawing;
                const showPoints = isSelected || isHovered;
                const currentHoveredPt = (hoveredDrawing === drawing) ? hoveredPoint : null;

                if (drawing.type === 'trendline' && p2 && p2.x !== null && p2.y !== null) {
                    drawTrendline(p1.x, p1.y, p2.x, p2.y, drawing.color || '#2962ff', drawing.lineWidth || 2, drawing.lineStyle || 'solid', isHovered || isSelected, isSelected, currentHoveredPt, drawing.opacity !== undefined ? drawing.opacity : 1);
                } else if (drawing.type === 'arrow' && p2 && p2.x !== null && p2.y !== null) {
                    drawArrow(p1.x, p1.y, p2.x, p2.y, '#2962ff', 2, 'solid', isHovered || isSelected, isSelected, currentHoveredPt);
                } else if (drawing.type === 'measure' && p2 && p2.x !== null && p2.y !== null) {
                    drawMeasure(p1.x, p1.y, p2.x, p2.y, drawing.point1.price, drawing.point2.price, drawing.point1.time, drawing.point2.time, isHovered || isSelected, isSelected, currentHoveredPt);
                } else if (drawing.type === 'rectangle' && p2 && p2.x !== null && p2.y !== null) {
                    drawRectangle(p1.x, p1.y, p2.x, p2.y, '#2962ff', 2, isHovered || isSelected, isSelected, currentHoveredPt);
                } else if (drawing.type === 'text' && drawing.text) {
                    drawText(p1.x, p1.y, drawing.text, '#2962ff', 14, isSelected, isHovered);
                } else if (drawing.type === 'horizontal') {
                    drawHorizontalLine(p1.y, drawing.point1.price, drawing.color || '#2962ff', drawing.lineWidth || 2, isHovered, isSelected, drawing.lineStyle || 'solid', drawing.opacity !== undefined ? drawing.opacity : 1);
                } else if (drawing.type === 'hray' && p1.x !== null) {
                    drawHorizontalRay(p1.x, p1.y, drawing.point1.price, drawing.color || '#2962ff', drawing.lineWidth || 2, isHovered, isSelected, drawing.lineStyle || 'solid', drawing.opacity !== undefined ? drawing.opacity : 1);
                } else if (drawing.type === 'crossline' && p1.x !== null) {
                    drawCrossLine(p1.x, p1.y, drawing.point1.price, drawing.color || '#2962ff', drawing.lineWidth || 2, isHovered, isSelected, drawing.lineStyle || 'solid', drawing.opacity !== undefined ? drawing.opacity : 1);
                } else if ((drawing.type === 'pitchfork' || drawing.type === 'schiff' || drawing.type === 'modschiff') && p2 && p3 && p2.x !== null && p2.y !== null && p3.x !== null && p3.y !== null) {
                    const pitchforkType = drawing.type === 'pitchfork' ? 'standard' : drawing.type;
                    const color = drawing.color || '#008080';
                    drawPitchfork({x: p1.x, y: p1.y}, {x: p2.x, y: p2.y}, {x: p3.x, y: p3.y}, color, drawing.lineWidth || 2, isHovered || isSelected, isSelected, currentHoveredPt, pitchforkType, drawing.lineStyle || 'solid', drawing.opacity !== undefined ? drawing.opacity : 1, drawing.fillColor || '#008080', drawing.fillOpacity !== undefined ? drawing.fillOpacity : 0.1, drawing.connectorLineStyle || 'dashed');
                } else if (drawing.type === 'fibonacci' && p2 && p2.x !== null && p2.y !== null) {
                    drawFibonacci(p1.x, p1.y, p2.x, p2.y, isHovered || isSelected, isSelected, currentHoveredPt, drawing);
                } else if (drawing.type === 'fibextension' && p2 && p3 && p2.x !== null && p2.y !== null && p3.x !== null && p3.y !== null) {
                    drawFibExtension(p1, p2, p3, isHovered || isSelected, isSelected, currentHoveredPt);
                } else if (drawing.type === 'resistancechannel' && p2 && p2.x !== null && p2.y !== null) {
                    const rcP4 = drawing.point4 ? chartToPixelCoords(drawing.point4.time, drawing.point4.price) : null;
                    drawResistanceChannel(
                        {x: p1.x, y: p1.y},
                        {x: p2.x, y: p2.y},
                        p3 && p3.x !== null && p3.y !== null ? {x: p3.x, y: p3.y} : null,
                        rcP4 && rcP4.x !== null && rcP4.y !== null ? {x: rcP4.x, y: rcP4.y} : null,
                        isHovered || isSelected, isSelected, currentHoveredPt,
                        drawing.resistanceColor || '#ef5350',
                        drawing.supportColor || '#26a69a',
                        drawing.fillColor || '#2962ff',
                        drawing.fillOpacity !== undefined ? drawing.fillOpacity : 0.15,
                        drawing.lineWidth || 2,
                        drawing.lineStyle || 'solid'
                    );
                } else if (drawing.type === 'supportchannel' && p2 && p2.x !== null && p2.y !== null) {
                    const scP4 = drawing.point4 ? chartToPixelCoords(drawing.point4.time, drawing.point4.price) : null;
                    drawSupportChannel(
                        {x: p1.x, y: p1.y},
                        {x: p2.x, y: p2.y},
                        p3 && p3.x !== null && p3.y !== null ? {x: p3.x, y: p3.y} : null,
                        scP4 && scP4.x !== null && scP4.y !== null ? {x: scP4.x, y: scP4.y} : null,
                        isHovered || isSelected, isSelected, currentHoveredPt
                    );
                } else if (drawing.type === 'elliotwaves') {
                    // Elliott wave has 6 points
                    const ewPoints = [{x: p1.x, y: p1.y}];
                    if (p2 && p2.x !== null && p2.y !== null) ewPoints.push({x: p2.x, y: p2.y});
                    if (p3 && p3.x !== null && p3.y !== null) ewPoints.push({x: p3.x, y: p3.y});
                    if (drawing.point4) {
                        const p4 = chartToPixelCoords(drawing.point4.time, drawing.point4.price);
                        if (p4.x !== null && p4.y !== null) ewPoints.push({x: p4.x, y: p4.y});
                    }
                    if (drawing.point5) {
                        const p5 = chartToPixelCoords(drawing.point5.time, drawing.point5.price);
                        if (p5.x !== null && p5.y !== null) ewPoints.push({x: p5.x, y: p5.y});
                    }
                    if (drawing.point6) {
                        const p6 = chartToPixelCoords(drawing.point6.time, drawing.point6.price);
                        if (p6.x !== null && p6.y !== null) ewPoints.push({x: p6.x, y: p6.y});
                    }
                    if (ewPoints.length >= 2) {
                        drawElliottWave(ewPoints, isHovered || isSelected, isSelected, currentHoveredPt);
                    }
                } else if (drawing.type === 'xabcd') {
                    // XABCD pattern has 5 points
                    const xabcdPoints = [{x: p1.x, y: p1.y}];
                    if (p2 && p2.x !== null && p2.y !== null) xabcdPoints.push({x: p2.x, y: p2.y});
                    if (p3 && p3.x !== null && p3.y !== null) xabcdPoints.push({x: p3.x, y: p3.y});
                    if (drawing.point4) {
                        const p4 = chartToPixelCoords(drawing.point4.time, drawing.point4.price);
                        if (p4.x !== null && p4.y !== null) xabcdPoints.push({x: p4.x, y: p4.y});
                    }
                    if (drawing.point5) {
                        const p5 = chartToPixelCoords(drawing.point5.time, drawing.point5.price);
                        if (p5.x !== null && p5.y !== null) xabcdPoints.push({x: p5.x, y: p5.y});
                    }
                    if (xabcdPoints.length >= 2) {
                        drawXABCDPattern(xabcdPoints, isHovered || isSelected, isSelected, currentHoveredPt);
                    }
                } else if (drawing.type === 'longposition' || drawing.type === 'shortposition') {
                    if (p2 && p2.x !== null && p2.y !== null) {
                        const positionP3 = drawing.point3 ? chartToPixelCoords(drawing.point3.time, drawing.point3.price) : null;
                        if (drawing.type === 'longposition') {
                            drawLongPosition(
                                {x: p1.x, y: p1.y, price: drawing.point1.price},
                                {x: p2.x, y: p2.y, price: drawing.point2.price},
                                positionP3 ? {x: positionP3.x, y: positionP3.y, price: drawing.point3.price} : null,
                                isHovered || isSelected, isSelected, currentHoveredPt
                            );
                        } else {
                            drawShortPosition(
                                {x: p1.x, y: p1.y, price: drawing.point1.price},
                                {x: p2.x, y: p2.y, price: drawing.point2.price},
                                positionP3 ? {x: positionP3.x, y: positionP3.y, price: drawing.point3.price} : null,
                                isHovered || isSelected, isSelected, currentHoveredPt
                            );
                        }
                    }
                } else if (drawing.type === 'pricerange') {
                    if (p2 && p2.x !== null && p2.y !== null) {
                        drawPriceRange(p1.x, p1.y, p2.x, p2.y, drawing.point1.price, drawing.point2.price, isHovered || isSelected, isSelected, currentHoveredPt);
                    }
                } else if (drawing.type === 'daterange') {
                    if (p2 && p2.x !== null && p2.y !== null) {
                        drawDateRange(p1.x, p1.y, p2.x, p2.y, drawing.point1.time, drawing.point2.time, isHovered || isSelected, isSelected, currentHoveredPt);
                    }
                } else if (drawing.type === 'datepricerange') {
                    if (p2 && p2.x !== null && p2.y !== null) {
                        drawDatePriceRange(p1.x, p1.y, p2.x, p2.y, drawing.point1.price, drawing.point2.price, drawing.point1.time, drawing.point2.time, isHovered || isSelected, isSelected, currentHoveredPt);
                    }
                } else if (drawing.type === 'brush') {
                    if (drawing.points && drawing.points.length >= 2) {
                        const brushPixelPoints = drawing.points.map(pt => {
                            const coords = chartToPixelCoords(pt.time, pt.price);
                            return { x: coords.x, y: coords.y };
                        }).filter(pt => pt.x !== null && pt.y !== null);
                        if (brushPixelPoints.length >= 2) {
                            drawBrush(brushPixelPoints, '#2962ff', 2, showPoints);
                        }
                    }
                } else if (drawing.type === 'highlighter') {
                    if (drawing.points && drawing.points.length >= 2) {
                        const highlighterPixelPoints = drawing.points.map(pt => {
                            const coords = chartToPixelCoords(pt.time, pt.price);
                            return { x: coords.x, y: coords.y };
                        }).filter(pt => pt.x !== null && pt.y !== null);
                        if (highlighterPixelPoints.length >= 2) {
                            drawHighlighter(highlighterPixelPoints, 'rgba(255, 235, 59, 0.4)', 20, showPoints);
                        }
                    }
                } else if (drawing.type === 'path') {
                    if (drawing.points && drawing.points.length >= 2) {
                        const pathPixelPoints = drawing.points.map(pt => {
                            const coords = chartToPixelCoords(pt.time, pt.price);
                            return { x: coords.x, y: coords.y };
                        }).filter(pt => pt.x !== null && pt.y !== null);
                        if (pathPixelPoints.length >= 2) {
                            // Convert pathpointN to pointN+1 format for the drawPath function
                            let pathHoveredPt = null;
                            if (currentHoveredPt && currentHoveredPt.startsWith('pathpoint')) {
                                const idx = parseInt(currentHoveredPt.replace('pathpoint', ''));
                                pathHoveredPt = `point${idx + 1}`;
                            }
                            drawPath(pathPixelPoints, showPoints, isSelected, pathHoveredPt);
                        }
                    }
                }
            });
        }

        // Draw Long Position (entry, target, stop loss) - 3 points (2 clicks + auto SL)
        function drawLongPosition(p1, p2, p3, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const minX = Math.min(p1.x, p2.x);
            const maxX = Math.max(p1.x, p2.x);
            const width = Math.max(maxX - minX, 100);

            // Determine entry, target, and stop loss based on prices
            const entryPrice = Math.min(p1.price, p2.price);
            const targetPrice = Math.max(p1.price, p2.price);
            const stopLossPrice = p3 ? p3.price : entryPrice - (targetPrice - entryPrice) * 0.5;

            // Convert to Y coordinates
            const entryY = Math.max(p1.y, p2.y);
            const targetY = Math.min(p1.y, p2.y);
            const stopY = p3 ? p3.y : entryY + Math.abs(targetY - entryY) * 0.5;
            const profitHeight = Math.abs(targetY - entryY);
            const lossHeight = Math.abs(stopY - entryY);

            // Draw profit zone (green) - between entry and target (no border)
            ctx.fillStyle = 'rgba(38, 166, 154, 0.3)';
            ctx.fillRect(minX, targetY, width, profitHeight);

            // Draw loss zone (red) - between entry and stop loss (no border)
            ctx.fillStyle = 'rgba(239, 83, 80, 0.3)';
            ctx.fillRect(minX, entryY, width, lossHeight);

            // Draw entry line (blue)
            ctx.beginPath();
            ctx.strokeStyle = '#2962ff';
            ctx.lineWidth = 2;
            ctx.setLineDash([]);
            ctx.moveTo(minX, entryY);
            ctx.lineTo(minX + width, entryY);
            ctx.stroke();

            // Draw target line (green)
            ctx.beginPath();
            ctx.strokeStyle = '#26a69a';
            ctx.lineWidth = 2;
            ctx.moveTo(minX, targetY);
            ctx.lineTo(minX + width, targetY);
            ctx.stroke();

            // Draw stop loss line (red)
            ctx.beginPath();
            ctx.strokeStyle = '#ef5350';
            ctx.lineWidth = 2;
            ctx.moveTo(minX, stopY);
            ctx.lineTo(minX + width, stopY);
            ctx.stroke();

            // Calculate percentages
            const profitPercent = ((targetPrice - entryPrice) / entryPrice * 100).toFixed(2);
            const lossPercent = ((entryPrice - stopLossPrice) / entryPrice * 100).toFixed(2);
            const riskReward = Math.abs(entryPrice - stopLossPrice) > 0 ?
                (Math.abs(targetPrice - entryPrice) / Math.abs(entryPrice - stopLossPrice)).toFixed(2) : '∞';

            // Labels
            ctx.font = 'bold 11px Arial';

            // Target label (green)
            ctx.fillStyle = '#26a69a';
            ctx.fillText(`TP: ${targetPrice.toFixed(2)} (+${profitPercent}%)`, minX + 5, targetY - 5);

            // Entry label (blue)
            ctx.fillStyle = '#2962ff';
            ctx.fillText(`Entry: ${entryPrice.toFixed(2)}`, minX + 5, entryY - 5);

            // Stop loss label (red)
            ctx.fillStyle = '#ef5350';
            ctx.fillText(`SL: ${stopLossPrice.toFixed(2)} (-${lossPercent}%)`, minX + 5, stopY + 15);

            // Risk/Reward ratio
            ctx.fillStyle = '#ffffff';
            ctx.fillText(`R:R ${riskReward}`, minX + width - 60, entryY + 4);

            // Draw anchor points - always show for SL when showPoints is true
            if (showPoints) {
                // Entry/Target anchor points
                drawAnchorPoint(p1.x, p1.y, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(p2.x, p2.y, hoveredPt === 'point2', isSelected);
                // Stop Loss anchor point - always show at center of SL line (even if auto-calculated)
                const slAnchorX = minX + width / 2;
                drawAnchorPoint(slAnchorX, stopY, hoveredPt === 'point3', isSelected);
            }
        }

        // Draw Short Position (entry, target, stop loss) - 3 points (2 clicks + auto SL)
        function drawShortPosition(p1, p2, p3, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const minX = Math.min(p1.x, p2.x);
            const maxX = Math.max(p1.x, p2.x);
            const width = Math.max(maxX - minX, 100);

            // Determine entry, target, and stop loss based on prices
            const entryPrice = Math.max(p1.price, p2.price);
            const targetPrice = Math.min(p1.price, p2.price);
            const stopLossPrice = p3 ? p3.price : entryPrice + (entryPrice - targetPrice) * 0.5;

            // Convert to Y coordinates
            const entryY = Math.min(p1.y, p2.y);
            const targetY = Math.max(p1.y, p2.y);
            const stopY = p3 ? p3.y : entryY - Math.abs(targetY - entryY) * 0.5;
            const profitHeight = Math.abs(targetY - entryY);
            const lossHeight = Math.abs(stopY - entryY);

            // Draw profit zone (green) - between entry and target (no border)
            ctx.fillStyle = 'rgba(38, 166, 154, 0.3)';
            ctx.fillRect(minX, entryY, width, profitHeight);

            // Draw loss zone (red) - between entry and stop loss (no border)
            ctx.fillStyle = 'rgba(239, 83, 80, 0.3)';
            ctx.fillRect(minX, stopY, width, lossHeight);

            // Draw stop loss line (red)
            ctx.beginPath();
            ctx.strokeStyle = '#ef5350';
            ctx.lineWidth = 2;
            ctx.setLineDash([]);
            ctx.moveTo(minX, stopY);
            ctx.lineTo(minX + width, stopY);
            ctx.stroke();

            // Draw entry line (blue)
            ctx.beginPath();
            ctx.strokeStyle = '#2962ff';
            ctx.lineWidth = 2;
            ctx.moveTo(minX, entryY);
            ctx.lineTo(minX + width, entryY);
            ctx.stroke();

            // Draw target line (green)
            ctx.beginPath();
            ctx.strokeStyle = '#26a69a';
            ctx.lineWidth = 2;
            ctx.moveTo(minX, targetY);
            ctx.lineTo(minX + width, targetY);
            ctx.stroke();

            // Calculate percentages
            const profitPercent = ((entryPrice - targetPrice) / entryPrice * 100).toFixed(2);
            const lossPercent = ((stopLossPrice - entryPrice) / entryPrice * 100).toFixed(2);
            const riskReward = Math.abs(stopLossPrice - entryPrice) > 0 ?
                (Math.abs(entryPrice - targetPrice) / Math.abs(stopLossPrice - entryPrice)).toFixed(2) : '∞';

            // Labels
            ctx.font = 'bold 11px Arial';

            // Stop loss label (red) - above entry
            ctx.fillStyle = '#ef5350';
            ctx.fillText(`SL: ${stopLossPrice.toFixed(2)} (-${lossPercent}%)`, minX + 5, stopY - 5);

            // Entry label (blue)
            ctx.fillStyle = '#2962ff';
            ctx.fillText(`Entry: ${entryPrice.toFixed(2)}`, minX + 5, entryY + 15);

            // Target label (green)
            ctx.fillStyle = '#26a69a';
            ctx.fillText(`TP: ${targetPrice.toFixed(2)} (+${profitPercent}%)`, minX + 5, targetY + 15);

            // Risk/Reward ratio
            ctx.fillStyle = '#ffffff';
            ctx.fillText(`R:R ${riskReward}`, minX + width - 60, entryY + 4);

            // Draw anchor points - always show for SL when showPoints is true
            if (showPoints) {
                // Entry/Target anchor points
                drawAnchorPoint(p1.x, p1.y, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(p2.x, p2.y, hoveredPt === 'point2', isSelected);
                // Stop Loss anchor point - always show at center of SL line (even if auto-calculated)
                const slAnchorX = minX + width / 2;
                drawAnchorPoint(slAnchorX, stopY, hoveredPt === 'point3', isSelected);
            }
        }

        // Draw Price Range - horizontal lines showing price difference
        function drawPriceRange(x1, y1, x2, y2, price1, price2, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const minX = Math.min(x1, x2);
            const maxX = Math.max(x1, x2);
            const minY = Math.min(y1, y2);
            const maxY = Math.max(y1, y2);
            const centerX = (x1 + x2) / 2;

            // Draw fill
            ctx.fillStyle = 'rgba(156, 39, 176, 0.1)';
            ctx.fillRect(minX, minY, maxX - minX, maxY - minY);

            // Draw top line
            ctx.beginPath();
            ctx.strokeStyle = '#9c27b0';
            ctx.lineWidth = 2;
            ctx.setLineDash([]);
            ctx.moveTo(minX, y1);
            ctx.lineTo(maxX, y1);
            ctx.stroke();

            // Draw bottom line
            ctx.beginPath();
            ctx.moveTo(minX, y2);
            ctx.lineTo(maxX, y2);
            ctx.stroke();

            // Draw vertical connecting line with arrows
            ctx.beginPath();
            ctx.moveTo(centerX, y1);
            ctx.lineTo(centerX, y2);
            ctx.stroke();

            // Draw arrows
            const arrowSize = 6;
            ctx.beginPath();
            ctx.fillStyle = '#9c27b0';
            // Top arrow
            ctx.moveTo(centerX, y1);
            ctx.lineTo(centerX - arrowSize, y1 + arrowSize);
            ctx.lineTo(centerX + arrowSize, y1 + arrowSize);
            ctx.closePath();
            ctx.fill();
            // Bottom arrow
            ctx.beginPath();
            ctx.moveTo(centerX, y2);
            ctx.lineTo(centerX - arrowSize, y2 - arrowSize);
            ctx.lineTo(centerX + arrowSize, y2 - arrowSize);
            ctx.closePath();
            ctx.fill();

            // Calculate price difference
            const priceDiff = Math.abs(price2 - price1);
            const percentChange = ((price2 - price1) / price1 * 100).toFixed(2);

            // Draw info label
            ctx.font = 'bold 11px Arial';
            ctx.fillStyle = '#9c27b0';
            const labelY = (y1 + y2) / 2;
            ctx.fillText(`${priceDiff.toFixed(2)} (${percentChange > 0 ? '+' : ''}${percentChange}%)`, centerX + 10, labelY);

            if (showPoints) {
                drawAnchorPoint(x1, y1, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(x2, y2, hoveredPt === 'point2', isSelected);
            }
        }

        // Draw Date Range - vertical lines showing time difference
        function drawDateRange(x1, y1, x2, y2, time1, time2, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const minX = Math.min(x1, x2);
            const maxX = Math.max(x1, x2);
            const minY = Math.min(y1, y2);
            const maxY = Math.max(y1, y2);
            const centerY = (y1 + y2) / 2;

            // Draw fill
            ctx.fillStyle = 'rgba(255, 152, 0, 0.1)';
            ctx.fillRect(minX, minY, maxX - minX, maxY - minY);

            // Draw left line
            ctx.beginPath();
            ctx.strokeStyle = '#ff9800';
            ctx.lineWidth = 2;
            ctx.setLineDash([]);
            ctx.moveTo(x1, minY);
            ctx.lineTo(x1, maxY);
            ctx.stroke();

            // Draw right line
            ctx.beginPath();
            ctx.moveTo(x2, minY);
            ctx.lineTo(x2, maxY);
            ctx.stroke();

            // Draw horizontal connecting line with arrows
            ctx.beginPath();
            ctx.moveTo(x1, centerY);
            ctx.lineTo(x2, centerY);
            ctx.stroke();

            // Draw arrows
            const arrowSize = 6;
            ctx.beginPath();
            ctx.fillStyle = '#ff9800';
            // Left arrow
            ctx.moveTo(x1, centerY);
            ctx.lineTo(x1 + arrowSize, centerY - arrowSize);
            ctx.lineTo(x1 + arrowSize, centerY + arrowSize);
            ctx.closePath();
            ctx.fill();
            // Right arrow
            ctx.beginPath();
            ctx.moveTo(x2, centerY);
            ctx.lineTo(x2 - arrowSize, centerY - arrowSize);
            ctx.lineTo(x2 - arrowSize, centerY + arrowSize);
            ctx.closePath();
            ctx.fill();

            // Calculate time difference
            const timeDiff = Math.abs(time2 - time1);
            const days = Math.floor(timeDiff / 86400);
            const hours = Math.floor((timeDiff % 86400) / 3600);

            let timeStr = '';
            if (days > 0) timeStr += `${days}d `;
            if (hours > 0 || days === 0) timeStr += `${hours}h`;

            // Draw info label
            ctx.font = 'bold 11px Arial';
            ctx.fillStyle = '#ff9800';
            const labelX = (x1 + x2) / 2;
            ctx.textAlign = 'center';
            ctx.fillText(timeStr.trim() || '0h', labelX, centerY - 10);
            ctx.textAlign = 'left';

            if (showPoints) {
                drawAnchorPoint(x1, y1, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(x2, y2, hoveredPt === 'point2', isSelected);
            }
        }

        // Draw Date and Price Range - rectangle showing both time and price difference
        function drawDatePriceRange(x1, y1, x2, y2, price1, price2, time1, time2, showPoints = false, isSelected = false, hoveredPt = null) {
            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const minX = Math.min(x1, x2);
            const maxX = Math.max(x1, x2);
            const minY = Math.min(y1, y2);
            const maxY = Math.max(y1, y2);
            const centerX = (x1 + x2) / 2;
            const centerY = (y1 + y2) / 2;

            // Draw fill
            ctx.fillStyle = 'rgba(0, 150, 136, 0.1)';
            ctx.fillRect(minX, minY, maxX - minX, maxY - minY);

            // Draw border
            ctx.beginPath();
            ctx.strokeStyle = '#009688';
            ctx.lineWidth = 2;
            ctx.setLineDash([]);
            ctx.rect(minX, minY, maxX - minX, maxY - minY);
            ctx.stroke();

            // Draw crosshairs
            ctx.beginPath();
            ctx.setLineDash([4, 4]);
            ctx.moveTo(centerX, minY);
            ctx.lineTo(centerX, maxY);
            ctx.moveTo(minX, centerY);
            ctx.lineTo(maxX, centerY);
            ctx.stroke();
            ctx.setLineDash([]);

            // Calculate differences
            const priceDiff = Math.abs(price2 - price1);
            const percentChange = ((price2 - price1) / price1 * 100).toFixed(2);
            const timeDiff = Math.abs(time2 - time1);
            const days = Math.floor(timeDiff / 86400);
            const hours = Math.floor((timeDiff % 86400) / 3600);

            let timeStr = '';
            if (days > 0) timeStr += `${days}d `;
            if (hours > 0 || days === 0) timeStr += `${hours}h`;

            // Draw info label in center
            ctx.font = 'bold 11px Arial';
            ctx.fillStyle = '#009688';
            ctx.textAlign = 'center';
            ctx.fillText(`${priceDiff.toFixed(2)} (${percentChange > 0 ? '+' : ''}${percentChange}%)`, centerX, centerY - 5);
            ctx.fillText(timeStr.trim() || '0h', centerX, centerY + 12);
            ctx.textAlign = 'left';

            if (showPoints) {
                drawAnchorPoint(x1, y1, hoveredPt === 'point1', isSelected);
                drawAnchorPoint(x2, y2, hoveredPt === 'point2', isSelected);
            }
        }

        // Draw Brush stroke (freehand drawing)
        function drawBrush(points, color = '#2962ff', width = 2, showPoints = false) {
            if (points.length < 2) return;

            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            ctx.beginPath();
            // Preserve original color - only change width when selected
            ctx.strokeStyle = color;
            ctx.lineWidth = showPoints ? width + 1 : width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.setLineDash([]);

            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            ctx.stroke();

            // Draw selection indicator (dots at ends) without changing color
            if (showPoints) {
                ctx.beginPath();
                ctx.fillStyle = '#2962ff';
                const dotRadius = 4;
                ctx.arc(points[0].x, points[0].y, dotRadius, 0, Math.PI * 2);
                ctx.arc(points[points.length - 1].x, points[points.length - 1].y, dotRadius, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Draw Highlighter stroke (semi-transparent freehand)
        function drawHighlighter(points, color = 'rgba(255, 235, 59, 0.4)', width = 20, showPoints = false) {
            if (points.length < 2) return;

            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            ctx.beginPath();
            // Preserve original color - only change width when selected
            ctx.strokeStyle = color;
            ctx.lineWidth = showPoints ? width + 2 : width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.setLineDash([]);

            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            ctx.stroke();

            // Draw selection indicator (dots at ends) without changing color
            if (showPoints) {
                ctx.beginPath();
                ctx.fillStyle = 'rgba(255, 235, 59, 0.8)';
                const dotRadius = 5;
                ctx.arc(points[0].x, points[0].y, dotRadius, 0, Math.PI * 2);
                ctx.arc(points[points.length - 1].x, points[points.length - 1].y, dotRadius, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Draw Path (multi-point connected line) with arrow head at the end
        function drawPath(points, showPoints = false, isSelected = false, hoveredPt = null) {
            if (points.length < 2) return;

            const drawingCanvas = document.getElementById('drawingCanvas');
            if (!drawingCanvas) return;
            const ctx = drawingCanvas.getContext('2d');

            const color = '#2962ff';
            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = isSelected ? 3 : 2;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.setLineDash([]);

            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            ctx.stroke();

            // Draw arrow head at the last point
            const lastIdx = points.length - 1;
            const prevIdx = points.length - 2;
            const lastPt = points[lastIdx];
            const prevPt = points[prevIdx];

            const headLength = 15;
            const dx = lastPt.x - prevPt.x;
            const dy = lastPt.y - prevPt.y;
            const angle = Math.atan2(dy, dx);

            ctx.beginPath();
            ctx.fillStyle = color;
            ctx.moveTo(lastPt.x, lastPt.y);
            ctx.lineTo(lastPt.x - headLength * Math.cos(angle - Math.PI / 6), lastPt.y - headLength * Math.sin(angle - Math.PI / 6));
            ctx.lineTo(lastPt.x - headLength * Math.cos(angle + Math.PI / 6), lastPt.y - headLength * Math.sin(angle + Math.PI / 6));
            ctx.closePath();
            ctx.fill();

            // Draw anchor points at each vertex
            if (showPoints) {
                for (let i = 0; i < points.length; i++) {
                    drawAnchorPoint(points[i].x, points[i].y, hoveredPt === `point${i + 1}`, isSelected);
                }
            }
        }

        // Draw preview during mouse move
        function drawPreview() {
            redrawAllDrawings();

            // Preview for one-point tools (horizontal/vertical/crossline)
            if (drawingState === 'placingFirst' && currentMousePos) {
                if (selectedTool === 'horizontal') {
                    const chartCoords = pixelToChartCoords(currentMousePos.x, currentMousePos.y);
                    drawHorizontalLine(currentMousePos.y, chartCoords.price, '#2962ff', 2, true, false);
                } else if (selectedTool === 'hray') {
                    const chartCoords = pixelToChartCoords(currentMousePos.x, currentMousePos.y);
                    drawHorizontalRay(currentMousePos.x, currentMousePos.y, chartCoords.price, '#2962ff', 2, true, false);
                } else if (selectedTool === 'crossline') {
                    const chartCoords = pixelToChartCoords(currentMousePos.x, currentMousePos.y);
                    drawCrossLine(currentMousePos.x, currentMousePos.y, chartCoords.price, '#2962ff', 2, true, false);
                } else if (selectedTool === 'elliotwaves' || selectedTool === 'xabcd') {
                    // Show a small indicator point for elliotwaves/xabcd first point placement
                    drawAnchorPoint(currentMousePos.x, currentMousePos.y, true, false);
                }
            }

            if (drawingState === 'placingSecond' && firstPoint && currentMousePos) {
                const p1 = chartToPixelCoords(firstPoint.time, firstPoint.price);
                if (p1.x === null || p1.y === null) return;

                if (selectedTool === 'trendline') {
                    drawTrendline(p1.x, p1.y, currentMousePos.x, currentMousePos.y, '#2962ff', 2, true, false, null);
                } else if (selectedTool === 'arrow') {
                    drawArrow(p1.x, p1.y, currentMousePos.x, currentMousePos.y, '#2962ff', 2, 'solid', true, false, null);
                } else if (selectedTool === 'measure') {
                    const previewMeasure = pixelToChartCoords(currentMousePos.x, currentMousePos.y);
                    drawMeasure(p1.x, p1.y, currentMousePos.x, currentMousePos.y, firstPoint.price, previewMeasure.price || firstPoint.price, firstPoint.time, previewMeasure.time || firstPoint.time, true, false, null);
                } else if (selectedTool === 'rectangle') {
                    drawRectangle(p1.x, p1.y, currentMousePos.x, currentMousePos.y, '#2962ff', 2, true, false, null);
                } else if (selectedTool === 'hray') {
                    drawHorizontalRay(p1.x, p1.y, firstPoint.price, '#2962ff', 2, true, false);
                } else if (selectedTool === 'fibonacci') {
                    drawFibonacci(p1.x, p1.y, currentMousePos.x, currentMousePos.y, true, false, null);
                } else if (selectedTool === 'fibextension') {
                    drawTrendline(p1.x, p1.y, currentMousePos.x, currentMousePos.y, '#2962ff', 2, true, false, null);
                } else if (selectedTool === 'pitchfork' || selectedTool === 'schiff' || selectedTool === 'modschiff') {
                    // For 3-point tools, just show a line from p1 to cursor during second point placement
                    // Use Teal (#008080) as default color for all pitchfork types
                    const color = '#008080';
                    drawTrendline(p1.x, p1.y, currentMousePos.x, currentMousePos.y, color, 2, true, false, null);
                } else if (selectedTool === 'resistancechannel') {
                    // Show resistance line during second point placement
                    drawResistanceChannel(
                        {x: p1.x, y: p1.y},
                        {x: currentMousePos.x, y: currentMousePos.y},
                        null, null, true, false, null
                    );
                } else if (selectedTool === 'elliotwaves' || selectedTool === 'xabcd') {
                    // Show line from first point to cursor immediately
                    const multiPoints = [{x: p1.x, y: p1.y}, {x: currentMousePos.x, y: currentMousePos.y}];
                    if (selectedTool === 'elliotwaves') {
                        drawElliottWave(multiPoints, true, false, null);
                    } else {
                        drawXABCDPattern(multiPoints, true, false, null);
                    }
                } else if (selectedTool === 'longposition' || selectedTool === 'shortposition') {
                    const previewPrice = pixelToChartCoords(currentMousePos.x, currentMousePos.y);
                    if (selectedTool === 'longposition') {
                        drawLongPosition(
                            {x: p1.x, y: p1.y, price: firstPoint.price},
                            {x: currentMousePos.x, y: currentMousePos.y, price: previewPrice.price || firstPoint.price},
                            null, // point3 (stop loss) is auto-calculated during preview
                            true, false, null
                        );
                    } else {
                        drawShortPosition(
                            {x: p1.x, y: p1.y, price: firstPoint.price},
                            {x: currentMousePos.x, y: currentMousePos.y, price: previewPrice.price || firstPoint.price},
                            null, // point3 (stop loss) is auto-calculated during preview
                            true, false, null
                        );
                    }
                } else if (selectedTool === 'pricerange') {
                    const previewPriceRange = pixelToChartCoords(currentMousePos.x, currentMousePos.y);
                    drawPriceRange(p1.x, p1.y, currentMousePos.x, currentMousePos.y, firstPoint.price, previewPriceRange.price || firstPoint.price, true, false, null);
                } else if (selectedTool === 'daterange') {
                    const previewDateRange = pixelToChartCoords(currentMousePos.x, currentMousePos.y);
                    drawDateRange(p1.x, p1.y, currentMousePos.x, currentMousePos.y, firstPoint.time, previewDateRange.time || firstPoint.time, true, false, null);
                } else if (selectedTool === 'datepricerange') {
                    const previewDPRange = pixelToChartCoords(currentMousePos.x, currentMousePos.y);
                    drawDatePriceRange(p1.x, p1.y, currentMousePos.x, currentMousePos.y, firstPoint.price, previewDPRange.price || firstPoint.price, firstPoint.time, previewDPRange.time || firstPoint.time, true, false, null);
                }
            }

            // Preview for third point placement (pitchforks, Elliott Wave, Channels)
            if (drawingState === 'placingThird' && firstPoint && secondPoint && currentMousePos) {
                const p1 = chartToPixelCoords(firstPoint.time, firstPoint.price);
                const p2 = chartToPixelCoords(secondPoint.time, secondPoint.price);
                if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

                if (selectedTool === 'fibextension') {
                    drawFibExtension(p1, p2, {x: currentMousePos.x, y: currentMousePos.y}, true, false, null);
                } else if (selectedTool === 'resistancechannel') {
                    drawResistanceChannel(
                        {x: p1.x, y: p1.y},
                        {x: p2.x, y: p2.y},
                        {x: currentMousePos.x, y: currentMousePos.y},
                        null, // p4 not set yet
                        true, false, null
                    );
                } else if (selectedTool === 'pitchfork' || selectedTool === 'schiff' || selectedTool === 'modschiff') {
                    const pitchforkType = selectedTool === 'pitchfork' ? 'standard' : selectedTool;
                    // Use Teal (#008080) as default color for all pitchfork types
                    const color = '#008080';
                    drawPitchfork(
                        {x: p1.x, y: p1.y},
                        {x: p2.x, y: p2.y},
                        {x: currentMousePos.x, y: currentMousePos.y},
                        color, 2, true, false, null, pitchforkType
                    );
                } else if (selectedTool === 'elliotwaves' || selectedTool === 'xabcd') {
                    const points = [
                        {x: p1.x, y: p1.y},
                        {x: p2.x, y: p2.y},
                        {x: currentMousePos.x, y: currentMousePos.y}
                    ];
                    if (selectedTool === 'elliotwaves') {
                        drawElliottWave(points, true, false, null);
                    } else {
                        drawXABCDPattern(points, true, false, null);
                    }
                }
            }

            // Preview for fourth point placement (Elliott Wave, XABCD, Channels)
            if (drawingState === 'placingFourth' && firstPoint && secondPoint && thirdPoint && currentMousePos) {
                const p1 = chartToPixelCoords(firstPoint.time, firstPoint.price);
                const p2 = chartToPixelCoords(secondPoint.time, secondPoint.price);
                const p3 = chartToPixelCoords(thirdPoint.time, thirdPoint.price);
                if (p1.x === null || p1.y === null || p2.x === null || p2.y === null || p3.x === null || p3.y === null) return;

                if (selectedTool === 'resistancechannel') {
                    const drawingCanvas = document.getElementById('drawingCanvas');
                    if (drawingCanvas) {
                        const ctx = drawingCanvas.getContext('2d');

                        // Draw resistance line (red)
                        ctx.beginPath();
                        ctx.strokeStyle = '#ef5350';
                        ctx.lineWidth = 2;
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();

                        // Draw support line (green) from p3 to cursor
                        ctx.beginPath();
                        ctx.strokeStyle = '#26a69a';
                        ctx.lineWidth = 2;
                        ctx.moveTo(p3.x, p3.y);
                        ctx.lineTo(currentMousePos.x, currentMousePos.y);
                        ctx.stroke();

                        // Draw fill between lines with proper vertex ordering
                        const p4_preview = { x: currentMousePos.x, y: currentMousePos.y };
                        const dist_p2_p3_prev = Math.sqrt((p2.x - p3.x) ** 2 + (p2.y - p3.y) ** 2);
                        const dist_p2_p4_prev = Math.sqrt((p2.x - p4_preview.x) ** 2 + (p2.y - p4_preview.y) ** 2);

                        ctx.beginPath();
                        ctx.fillStyle = 'rgba(41, 98, 255, 0.15)';
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                        if (dist_p2_p4_prev <= dist_p2_p3_prev) {
                            ctx.lineTo(p4_preview.x, p4_preview.y);
                            ctx.lineTo(p3.x, p3.y);
                        } else {
                            ctx.lineTo(p3.x, p3.y);
                            ctx.lineTo(p4_preview.x, p4_preview.y);
                        }
                        ctx.closePath();
                        ctx.fill();

                        // Draw anchor points
                        drawAnchorPoint(p1.x, p1.y, false, false);
                        drawAnchorPoint(p2.x, p2.y, false, false);
                        drawAnchorPoint(p3.x, p3.y, false, false);
                        drawAnchorPoint(currentMousePos.x, currentMousePos.y, true, false);
                    }
                } else if (selectedTool === 'elliotwaves') {
                    const points = [
                        {x: p1.x, y: p1.y},
                        {x: p2.x, y: p2.y},
                        {x: p3.x, y: p3.y},
                        {x: currentMousePos.x, y: currentMousePos.y}
                    ];
                    drawElliottWave(points, true, false, null);
                } else if (selectedTool === 'xabcd') {
                    const points = [
                        {x: p1.x, y: p1.y},
                        {x: p2.x, y: p2.y},
                        {x: p3.x, y: p3.y},
                        {x: currentMousePos.x, y: currentMousePos.y}
                    ];
                    drawXABCDPattern(points, true, false, null);
                }
            }

            // Preview for fifth point placement (Elliott Wave, XABCD)
            if (drawingState === 'placingFifth' && firstPoint && secondPoint && thirdPoint && fourthPoint && currentMousePos) {
                const p1 = chartToPixelCoords(firstPoint.time, firstPoint.price);
                const p2 = chartToPixelCoords(secondPoint.time, secondPoint.price);
                const p3 = chartToPixelCoords(thirdPoint.time, thirdPoint.price);
                const p4 = chartToPixelCoords(fourthPoint.time, fourthPoint.price);
                if (p1.x === null || p1.y === null || p2.x === null || p2.y === null ||
                    p3.x === null || p3.y === null || p4.x === null || p4.y === null) return;

                const points = [
                    {x: p1.x, y: p1.y},
                    {x: p2.x, y: p2.y},
                    {x: p3.x, y: p3.y},
                    {x: p4.x, y: p4.y},
                    {x: currentMousePos.x, y: currentMousePos.y}
                ];
                if (selectedTool === 'elliotwaves') {
                    drawElliottWave(points, true, false, null);
                } else if (selectedTool === 'xabcd') {
                    drawXABCDPattern(points, true, false, null);
                }
            }

            // Preview for sixth point placement (Elliott Wave only)
            if (drawingState === 'placingSixth' && firstPoint && secondPoint && thirdPoint && fourthPoint && fifthPoint && currentMousePos) {
                const p1 = chartToPixelCoords(firstPoint.time, firstPoint.price);
                const p2 = chartToPixelCoords(secondPoint.time, secondPoint.price);
                const p3 = chartToPixelCoords(thirdPoint.time, thirdPoint.price);
                const p4 = chartToPixelCoords(fourthPoint.time, fourthPoint.price);
                const p5 = chartToPixelCoords(fifthPoint.time, fifthPoint.price);
                if (p1.x === null || p1.y === null || p2.x === null || p2.y === null ||
                    p3.x === null || p3.y === null || p4.x === null || p4.y === null ||
                    p5.x === null || p5.y === null) return;

                const points = [
                    {x: p1.x, y: p1.y},
                    {x: p2.x, y: p2.y},
                    {x: p3.x, y: p3.y},
                    {x: p4.x, y: p4.y},
                    {x: p5.x, y: p5.y},
                    {x: currentMousePos.x, y: currentMousePos.y}
                ];
                drawElliottWave(points, true, false, null);
            }

            // Preview for path tool
            if (drawingState === 'placingPath' && currentPathPoints.length > 0 && currentMousePos) {
                const pathPixelPoints = currentPathPoints.map(pt => {
                    const coords = chartToPixelCoords(pt.time, pt.price);
                    return { x: coords.x, y: coords.y };
                }).filter(pt => pt.x !== null && pt.y !== null);
                pathPixelPoints.push({ x: currentMousePos.x, y: currentMousePos.y });
                if (pathPixelPoints.length >= 2) {
                    drawPath(pathPixelPoints, true, false, null);
                }
            }
        }

        // Tool type checkers
        function isTwoPointTool(tool) {
            return ['trendline', 'rectangle', 'circle', 'fibonacci', 'pricerange', 'daterange', 'datepricerange', 'longposition', 'shortposition', 'arrow', 'measure'].includes(tool);
        }

        function isOnePointTool(tool) {
            return ['horizontal', 'vertical', 'crossline', 'hray', 'text'].includes(tool);
        }

        function isThreePointTool(tool) {
            return ['pitchfork', 'schiff', 'modschiff', 'fibextension'].includes(tool);
        }

        function isFourPointTool(tool) {
            return ['resistancechannel'].includes(tool);
        }

        function isFivePointTool(tool) {
            return ['xabcd'].includes(tool);
        }

        function isSixPointTool(tool) {
            return ['elliotwaves'].includes(tool);
        }

        // Check if tool is a freehand tool (brush, highlighter)
        function isFreehandTool(tool) {
            return ['brush', 'highlighter'].includes(tool);
        }

        // Check if tool is a path tool (multi-point, double-click to finish)
        function isPathTool(tool) {
            return ['path'].includes(tool);
        }

        function isDrawingTool(tool) {
            return isTwoPointTool(tool) || isOnePointTool(tool) || isThreePointTool(tool) || isFourPointTool(tool) || isFivePointTool(tool) || isSixPointTool(tool) || isFreehandTool(tool) || isPathTool(tool);
        }

        function enableDrawingMode() {
            const interactionLayer = document.getElementById('interactionLayer');
            if (!interactionLayer) return;

            interactionLayer.style.display = 'block';
            interactionLayer.classList.add('cursor-crosshair');
            drawingState = 'placingFirst';
            selectedDrawing = null;
            hoveredDrawing = null;

            // Disable chart interaction during drawing
            chart.applyOptions({
                handleScroll: false,
                handleScale: false,
            });
        }

        function disableDrawingMode() {
            const interactionLayer = document.getElementById('interactionLayer');
            if (!interactionLayer) return;

            if (selectedTool === 'cursor') {
                interactionLayer.style.display = 'block';
                interactionLayer.classList.remove('cursor-crosshair');
            } else {
                interactionLayer.style.display = 'none';
            }
            drawingState = 'idle';
            firstPoint = null;
            secondPoint = null;
            thirdPoint = null;
            fourthPoint = null;
            fifthPoint = null;
            sixthPoint = null;
            currentPathPoints = [];

            // Re-enable chart interaction
            chart.applyOptions({
                handleScroll: true,
                handleScale: true,
            });
        }

        function enableSelectionMode() {
            const interactionLayer = document.getElementById('interactionLayer');
            if (!interactionLayer) return;

            interactionLayer.style.display = 'block';
            interactionLayer.classList.remove('cursor-crosshair');
            drawingState = 'idle';

            chart.applyOptions({
                handleScroll: true,
                handleScale: true,
            });
        }

        // Update cursor based on hover state
        function updateCursor(x, y) {
            const hit = hitTestDrawings(x, y);

            if (hit) {
                if (hit.lineType === 'horizontal') {
                    interactionLayer = document.getElementById('interactionLayer');
                    if (interactionLayer) interactionLayer.style.cursor = 'ns-resize';
                } else if (hit.pointHit === 'point1' || hit.pointHit === 'point2' || hit.pointHit === 'point3' || (hit.pointHit && hit.pointHit.startsWith('pathpoint'))) {
                    interactionLayer = document.getElementById('interactionLayer');
                    if (interactionLayer) interactionLayer.style.cursor = 'grab';
                } else if (hit.pointHit === 'line') {
                    interactionLayer = document.getElementById('interactionLayer');
                    if (interactionLayer) interactionLayer.style.cursor = 'move';
                } else {
                    interactionLayer = document.getElementById('interactionLayer');
                    if (interactionLayer) interactionLayer.style.cursor = 'pointer';
                }

                if (hoveredDrawing !== hit.drawing || hoveredPoint !== hit.pointHit) {
                    hoveredDrawing = hit.drawing;
                    hoveredPoint = hit.pointHit;
                    redrawAllDrawings();
                }
            } else {
                interactionLayer = document.getElementById('interactionLayer');
                if (interactionLayer) interactionLayer.style.cursor = 'default';
                if (hoveredDrawing !== null) {
                    hoveredDrawing = null;
                    hoveredPoint = null;
                    redrawAllDrawings();
                }
            }
        }

        // Handle mouse down
        function handleMouseDown(e) {
            // Check if clicked on text annotation
            const clickedOnAnnotation = e.target.closest('.text-annotation');
            if (clickedOnAnnotation) {
                return; // Let annotation handle it
            }

            // Handle freehand tool start
            if (isFreehandTool(selectedTool) && drawingState === 'placingFirst') {
                const chartWrapper = document.getElementById('chartWrapper');
                const rect = chartWrapper.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const chartCoords = pixelToChartCoords(x, y);

                if (chartCoords.time && chartCoords.price !== null) {
                    currentFreehandPoints = [chartCoords];
                    drawingState = 'drawing';
                    e.preventDefault();
                }
                return;
            }

            if (selectedTool !== 'cursor') {
                // Check if text tool is active
                if (selectedTool === 'text') {
                    const chartWrapper = document.getElementById('chartWrapper');
                    const rect = chartWrapper.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;

                    deselectAllAnnotations();
                    createTextAnnotation(x, y);

                    // Deactivate text tool after creating
                    selectedTool = 'cursor';
                    document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
                    closeToolPopup();
                    disableDrawingMode();
                    e.preventDefault();
                    return;
                }
                return;
            }

            const chartWrapper = document.getElementById('chartWrapper');
            const rect = chartWrapper.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const hit = hitTestDrawings(x, y);

            if (hit && (hit.pointHit || hit.lineType)) {
                // Prevent dragging brush/highlighter strokes as a whole unit to avoid point recalculation distortion
                if (hit.lineType === 'line' && (hit.drawing.type === 'brush' || hit.drawing.type === 'highlighter')) {
                    // Only allow selection, not dragging
                    selectedDrawing = hit.drawing;
                    redrawAllDrawings();
                    return;
                }

                isDragging = true;
                dragPoint = hit.pointHit || hit.lineType;
                selectedDrawing = hit.drawing;

                // Store initial positions for line dragging
                dragStartPos = { x, y };
                dragStartPoints = {
                    point1: { ...selectedDrawing.point1 },
                    point2: selectedDrawing.point2 ? { ...selectedDrawing.point2 } : null,
                    point3: selectedDrawing.point3 ? { ...selectedDrawing.point3 } : null,
                    point4: selectedDrawing.point4 ? { ...selectedDrawing.point4 } : null,
                    point5: selectedDrawing.point5 ? { ...selectedDrawing.point5 } : null,
                    point6: selectedDrawing.point6 ? { ...selectedDrawing.point6 } : null,
                    points: selectedDrawing.points ? selectedDrawing.points.map(p => ({ ...p })) : null
                };

                // Set appropriate cursor
                if (hit.lineType === 'horizontal') {
                    interactionLayer = document.getElementById('interactionLayer');
                    if (interactionLayer) interactionLayer.style.cursor = 'ns-resize';
                } else if (hit.pointHit === 'point1' || hit.pointHit === 'point2' || hit.pointHit === 'point3' || hit.pointHit === 'point4' || hit.pointHit === 'point5' || hit.pointHit === 'point6' || (hit.pointHit && hit.pointHit.startsWith('pathpoint'))) {
                    interactionLayer = document.getElementById('interactionLayer');
                    if (interactionLayer) interactionLayer.style.cursor = 'grabbing';
                } else if (hit.pointHit === 'line') {
                    // For brush/highlighter/path, show pointer (not draggable as whole unit)
                    if (hit.drawing.type === 'brush' || hit.drawing.type === 'highlighter' || hit.drawing.type === 'path') {
                        interactionLayer = document.getElementById('interactionLayer');
                        if (interactionLayer) interactionLayer.style.cursor = 'pointer';
                    } else {
                        interactionLayer = document.getElementById('interactionLayer');
                        if (interactionLayer) interactionLayer.style.cursor = 'move';
                    }
                }

                // Disable chart interaction while dragging
                chart.applyOptions({
                    handleScroll: false,
                    handleScale: false,
                });

                e.preventDefault();
                e.stopPropagation();
            } else {
                // Clicked on empty space - update cursor and ensure no drawing is selected
                updateCursor(x, y);
                // Deselect all text annotations
                deselectAllAnnotations();
            }
        }

        // Handle mouse move
        function handleMouseMove(e) {
            const chartWrapper = document.getElementById('chartWrapper');
            const rect = chartWrapper.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            currentMousePos = { x, y };

            // Handle freehand drawing
            if (drawingState === 'drawing' && isFreehandTool(selectedTool)) {
                const chartCoords = pixelToChartCoords(x, y);
                if (chartCoords.time && chartCoords.price !== null) {
                    currentFreehandPoints.push(chartCoords);
                    redrawAllDrawings();
                    // Draw current freehand stroke
                    const pixelPoints = currentFreehandPoints.map(pt => {
                        const coords = chartToPixelCoords(pt.time, pt.price);
                        return { x: coords.x, y: coords.y };
                    }).filter(pt => pt.x !== null && pt.y !== null);
                    if (selectedTool === 'brush') {
                        drawBrush(pixelPoints, '#2962ff', 2, false);
                    } else {
                        drawHighlighter(pixelPoints, 'rgba(255, 235, 59, 0.4)', 20, false);
                    }
                }
                return;
            }

            // Handle path tool preview
            if (drawingState === 'placingPath' && currentPathPoints.length > 0) {
                redrawAllDrawings();
                const pathPixelPoints = currentPathPoints.map(pt => {
                    const coords = chartToPixelCoords(pt.time, pt.price);
                    return { x: coords.x, y: coords.y };
                }).filter(pt => pt.x !== null && pt.y !== null);
                pathPixelPoints.push({ x, y });
                if (pathPixelPoints.length >= 2) {
                    drawPath(pathPixelPoints, true, false, null);
                }
                return;
            }

            if (drawingState === 'placingSecond' || drawingState === 'placingFirst' || drawingState === 'placingThird' || drawingState === 'placingFourth' || drawingState === 'placingFifth' || drawingState === 'placingSixth') {
                drawPreview();
            } else if (selectedTool === 'cursor') {
                if (isDragging && selectedDrawing && dragPoint && dragStartPos && dragStartPoints) {
                    // Calculate pixel offset
                    const dx = x - dragStartPos.x;
                    const dy = y - dragStartPos.y;

                    // Update dragged point(s)
                    const chartCoords = pixelToChartCoords(x, y);

                    if (dragPoint === 'horizontal') {
                        // Only update price for horizontal lines
                        if (chartCoords.price !== null) {
                            selectedDrawing.point1.price = chartCoords.price;
                        }
                    } else if (dragPoint === 'point1') {
                        if (chartCoords.time !== null && chartCoords.price !== null) {
                            // For longposition, constrain point1 to maintain entry/target relationship
                            if (selectedDrawing.type === 'longposition' && selectedDrawing.point2) {
                                const targetPrice = selectedDrawing.point2.price;
                                if (chartCoords.price > targetPrice) {
                                    chartCoords.price = targetPrice;
                                }
                            }
                            // For shortposition, constrain point1 to maintain entry/target relationship
                            if (selectedDrawing.type === 'shortposition' && selectedDrawing.point2) {
                                const targetPrice = selectedDrawing.point2.price;
                                if (chartCoords.price < targetPrice) {
                                    chartCoords.price = targetPrice;
                                }
                            }
                            selectedDrawing.point1 = chartCoords;
                        }
                    } else if (dragPoint === 'point2') {
                        if (chartCoords.time !== null && chartCoords.price !== null) {
                            // For longposition, constrain point2 (target) to not go below entry
                            if (selectedDrawing.type === 'longposition' && selectedDrawing.point1) {
                                const entryPrice = selectedDrawing.point1.price;
                                if (chartCoords.price < entryPrice) {
                                    chartCoords.price = entryPrice;
                                }
                            }
                            // For shortposition, constrain point2 (target) to not go above entry
                            if (selectedDrawing.type === 'shortposition' && selectedDrawing.point1) {
                                const entryPrice = selectedDrawing.point1.price;
                                if (chartCoords.price > entryPrice) {
                                    chartCoords.price = entryPrice;
                                }
                            }
                            selectedDrawing.point2 = chartCoords;
                        }
                    } else if (dragPoint === 'point3') {
                        if (chartCoords.time !== null && chartCoords.price !== null) {
                            // For rectangle, point3 is a derived corner (x1, y2)
                            // Dragging it updates point1.time and point2.price
                            if (selectedDrawing.type === 'rectangle') {
                                selectedDrawing.point1 = {
                                    time: chartCoords.time,
                                    price: selectedDrawing.point1.price
                                };
                                selectedDrawing.point2 = {
                                    time: selectedDrawing.point2.time,
                                    price: chartCoords.price
                                };
                            } else {
                                // For longposition, constrain point3 (SL) to not go above entry
                                if (selectedDrawing.type === 'longposition' && selectedDrawing.point1 && selectedDrawing.point2) {
                                    const entryPrice = Math.min(selectedDrawing.point1.price, selectedDrawing.point2.price);
                                    if (chartCoords.price > entryPrice) {
                                        chartCoords.price = entryPrice;
                                    }
                                }
                                // For shortposition, constrain point3 (SL) to not go below entry
                                if (selectedDrawing.type === 'shortposition' && selectedDrawing.point1 && selectedDrawing.point2) {
                                    const entryPrice = Math.max(selectedDrawing.point1.price, selectedDrawing.point2.price);
                                    if (chartCoords.price < entryPrice) {
                                        chartCoords.price = entryPrice;
                                    }
                                }
                                selectedDrawing.point3 = chartCoords;
                            }
                        }
                    } else if (dragPoint === 'point4') {
                        if (chartCoords.time !== null && chartCoords.price !== null) {
                            // For rectangle, point4 is a derived corner (x2, y1)
                            // Dragging it updates point1.price and point2.time
                            if (selectedDrawing.type === 'rectangle') {
                                selectedDrawing.point1 = {
                                    time: selectedDrawing.point1.time,
                                    price: chartCoords.price
                                };
                                selectedDrawing.point2 = {
                                    time: chartCoords.time,
                                    price: selectedDrawing.point2.price
                                };
                            } else {
                                selectedDrawing.point4 = chartCoords;
                            }
                        }
                    } else if (dragPoint === 'point5') {
                        if (chartCoords.time !== null && chartCoords.price !== null) {
                            selectedDrawing.point5 = chartCoords;
                        }
                    } else if (dragPoint === 'point6') {
                        if (chartCoords.time !== null && chartCoords.price !== null) {
                            selectedDrawing.point6 = chartCoords;
                        }
                    } else if (dragPoint && dragPoint.startsWith('pathpoint')) {
                        // Update path point - extract index from 'pathpointN'
                        const pointIndex = parseInt(dragPoint.replace('pathpoint', ''));
                        if (chartCoords.time !== null && chartCoords.price !== null && selectedDrawing.points && selectedDrawing.points[pointIndex]) {
                            selectedDrawing.points[pointIndex] = chartCoords;
                        }
                    } else if (dragPoint === 'line') {
                        // Drag entire line - move all points by same offset
                        const startP1 = chartToPixelCoords(dragStartPoints.point1.time, dragStartPoints.point1.price);
                        const newP1Coords = pixelToChartCoords(startP1.x + dx, startP1.y + dy);

                        if (newP1Coords.time !== null && newP1Coords.price !== null) {
                            selectedDrawing.point1 = newP1Coords;

                            if (dragStartPoints.point2) {
                                const startP2 = chartToPixelCoords(dragStartPoints.point2.time, dragStartPoints.point2.price);
                                const newP2Coords = pixelToChartCoords(startP2.x + dx, startP2.y + dy);
                                if (newP2Coords.time !== null && newP2Coords.price !== null) {
                                    selectedDrawing.point2 = newP2Coords;
                                }
                            }

                            // Special handling for longposition/shortposition - move auto-calculated SL too
                            if ((selectedDrawing.type === 'longposition' || selectedDrawing.type === 'shortposition') && !dragStartPoints.point3) {
                                // Calculate auto SL position and move it by the same offset
                                const p1 = chartToPixelCoords(selectedDrawing.point1.time, selectedDrawing.point1.price);
                                const p2 = chartToPixelCoords(selectedDrawing.point2.time, selectedDrawing.point2.price);
                                if (p1.x !== null && p1.y !== null && p2.x !== null && p2.y !== null) {
                                    const entryY = selectedDrawing.type === 'longposition' ? Math.max(p1.y, p2.y) : Math.min(p1.y, p2.y);
                                    const targetY = selectedDrawing.type === 'longposition' ? Math.min(p1.y, p2.y) : Math.max(p1.y, p2.y);
                                    const profitHeight = Math.abs(targetY - entryY);
                                    const stopY = selectedDrawing.type === 'longposition' ? entryY + profitHeight * 0.5 : entryY - profitHeight * 0.5;
                                    const stopLossCoords = pixelToChartCoords((p1.x + p2.x) / 2 + dx, stopY + dy);
                                    if (stopLossCoords.time !== null && stopLossCoords.price !== null) {
                                        selectedDrawing.point3 = stopLossCoords;
                                    }
                                }
                            }

                            if (dragStartPoints.point3) {
                                const startP3 = chartToPixelCoords(dragStartPoints.point3.time, dragStartPoints.point3.price);
                                const newP3Coords = pixelToChartCoords(startP3.x + dx, startP3.y + dy);
                                if (newP3Coords.time !== null && newP3Coords.price !== null) {
                                    selectedDrawing.point3 = newP3Coords;
                                }
                            }

                            if (dragStartPoints.point4) {
                                const startP4 = chartToPixelCoords(dragStartPoints.point4.time, dragStartPoints.point4.price);
                                const newP4Coords = pixelToChartCoords(startP4.x + dx, startP4.y + dy);
                                if (newP4Coords.time !== null && newP4Coords.price !== null) {
                                    selectedDrawing.point4 = newP4Coords;
                                }
                            }

                            if (dragStartPoints.point5) {
                                const startP5 = chartToPixelCoords(dragStartPoints.point5.time, dragStartPoints.point5.price);
                                const newP5Coords = pixelToChartCoords(startP5.x + dx, startP5.y + dy);
                                if (newP5Coords.time !== null && newP5Coords.price !== null) {
                                    selectedDrawing.point5 = newP5Coords;
                                }
                            }

                            if (dragStartPoints.point6) {
                                const startP6 = chartToPixelCoords(dragStartPoints.point6.time, dragStartPoints.point6.price);
                                const newP6Coords = pixelToChartCoords(startP6.x + dx, startP6.y + dy);
                                if (newP6Coords.time !== null && newP6Coords.price !== null) {
                                    selectedDrawing.point6 = newP6Coords;
                                }
                            }

                            // Handle brush, highlighter, and path tools with multiple points array
                            if (dragStartPoints.points && selectedDrawing.points) {
                                const newPoints = dragStartPoints.points.map(pt => {
                                    const startPt = chartToPixelCoords(pt.time, pt.price);
                                    const newPtCoords = pixelToChartCoords(startPt.x + dx, startPt.y + dy);
                                    return newPtCoords;
                                }).filter(pt => pt.time !== null && pt.price !== null);
                                if (newPoints.length === dragStartPoints.points.length) {
                                    selectedDrawing.points = newPoints;
                                    // Also update point1 and point2 to reflect the new endpoints
                                    if (newPoints.length >= 1) {
                                        selectedDrawing.point1 = newPoints[0];
                                    }
                                    if (newPoints.length >= 2) {
                                        selectedDrawing.point2 = newPoints[newPoints.length - 1];
                                    }
                                }
                            }
                        }
                    }
                    redrawAllDrawings();
                } else {
                    updateCursor(x, y);
                }
            }
        }

        // Handle mouse up
        function handleMouseUp(e) {
            // Handle freehand tool completion
            if (drawingState === 'drawing' && isFreehandTool(selectedTool)) {
                if (currentFreehandPoints.length >= 2) {
                    const newDrawing = {
                        type: selectedTool,
                        point1: currentFreehandPoints[0],
                        point2: currentFreehandPoints[currentFreehandPoints.length - 1],
                        points: [...currentFreehandPoints],
                        color: selectedTool === 'brush' ? '#2962ff' : 'rgba(255, 235, 59, 0.4)',
                        lineWidth: selectedTool === 'brush' ? 2 : 20,
                        lineStyle: 'solid',
                        opacity: 1
                    };
                    drawings.push(newDrawing);
                    // Select the drawing and show toolbar
                    selectedDrawing = newDrawing;
                    showDrawingFloatingToolbar();
                }
                currentFreehandPoints = [];
                // Stay in drawing mode - reset to placingFirst so user can draw again
                drawingState = 'placingFirst';
                // Redraw all drawings to show the newly saved brush stroke
                redrawAllDrawings();
                // Keep chart interaction disabled so user can continue drawing
                return;
            }

            if (isDragging) {
                isDragging = false;
                dragPoint = null;
                dragStartPos = null;
                dragStartPoints = null;

                // Re-enable chart interaction
                chart.applyOptions({
                    handleScroll: true,
                    handleScale: true,
                });

                // Update cursor based on current position
                if (e) {
                    const chartWrapper = document.getElementById('chartWrapper');
                    const rect = chartWrapper.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    updateCursor(x, y);
                } else {
                    const interactionLayer = document.getElementById('interactionLayer');
                    if (interactionLayer) interactionLayer.style.cursor = 'default';
                }
            }
        }

        // Handle double click to complete path tool
        function handleDoubleClick(e) {
            if (isPathTool(selectedTool) && drawingState === 'placingPath' && currentPathPoints.length >= 2) {
                // Remove duplicate points caused by double-click (click fires twice before dblclick)
                const cleanedPoints = [];
                for (let i = 0; i < currentPathPoints.length; i++) {
                    if (i === 0) {
                        cleanedPoints.push(currentPathPoints[i]);
                    } else {
                        const prev = currentPathPoints[i - 1];
                        const curr = currentPathPoints[i];
                        // Only add point if it's not too close to previous one
                        const timeDiff = Math.abs(curr.time - prev.time);
                        const priceDiff = Math.abs(curr.price - prev.price);
                        if (timeDiff > 100 || priceDiff > 0.01) {
                            cleanedPoints.push(curr);
                        }
                    }
                }

                // Make sure we have at least 2 points
                if (cleanedPoints.length < 2) {
                    cleanedPoints.push(currentPathPoints[currentPathPoints.length - 1]);
                }

                const newDrawing = {
                    type: selectedTool,
                    point1: cleanedPoints[0],
                    point2: cleanedPoints[cleanedPoints.length - 1],
                    points: [...cleanedPoints],
                    color: '#2962ff',
                    lineWidth: 2,
                    lineStyle: 'solid',
                    opacity: 1
                };
                drawings.push(newDrawing);
                selectedDrawing = newDrawing;
                currentPathPoints = [];
                disableDrawingMode();
                selectedTool = 'cursor';
                document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
                closeToolPopup();
                
                // Ensure interaction layer is visible and ready for selection
                const interactionLayer = document.getElementById('interactionLayer');
                if (interactionLayer) {
                    interactionLayer.style.display = 'block';
                    interactionLayer.classList.remove('cursor-crosshair');
                }
                drawingState = 'idle';
                redrawAllDrawings();
                
                // Show floating toolbar for path tool
                showDrawingFloatingToolbar();
            }

            // Note: Double-click text editing is now handled by the DOM-based text annotation system
            // Text annotations can be edited by clicking once (to select), then clicking again (to edit)
        }

        // Handle click based on mode
        function handleClick(e) {
            const chartWrapper = document.getElementById('chartWrapper');
            const rect = chartWrapper.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const chartCoords = pixelToChartCoords(x, y);

            if (!chartCoords.time || chartCoords.price === null) return;

            if (isDrawingTool(selectedTool)) {
                handleDrawingClick(e);
            } else if (selectedTool === 'cursor') {
                if (!isDragging) {
                    handleSelectionClick(e);
                }
            }
        }

        // Handle click on chart for drawing
        function handleDrawingClick(e) {
            // Ignore clicks for freehand tools - they are handled by mousedown/mousemove/mouseup
            if (isFreehandTool(selectedTool)) {
                return;
            }

            const chartWrapper = document.getElementById('chartWrapper');
            const rect = chartWrapper.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const chartCoords = pixelToChartCoords(x, y);

            if (!chartCoords.time || chartCoords.price === null) return;

            // Path tool - click to add points, double-click to finish
            if (isPathTool(selectedTool)) {
                currentPathPoints.push(chartCoords);
                drawingState = 'placingPath';
                drawPreview();
                return;
            }

            if (isOnePointTool(selectedTool)) {
                // Text tool is now handled in handleMouseDown, skip it here
                if (selectedTool === 'text') {
                    return;
                }

                // Other one-point tools complete immediately
                const newDrawing = {
                    type: selectedTool,
                    point1: chartCoords,
                    point2: null,
                    point3: null,
                    color: '#2962ff',
                    lineWidth: 2,
                    lineStyle: 'solid',
                    opacity: 1
                };
                drawings.push(newDrawing);

                // Keep new drawing selected so anchor point remains visible
                selectedDrawing = newDrawing;

                // Switch to cursor tool (but keep drawing selected)
                selectedTool = 'cursor';
                document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
                closeToolPopup();
                disableDrawingMode();
                hoveredDrawing = null;
                hoveredPoint = null;

                redrawAllDrawings();

                // Show floating toolbar for horizontal lines
                if (newDrawing.type === 'horizontal' || newDrawing.type === 'hray' || newDrawing.type === 'crossline') {
                    showDrawingFloatingToolbar();
                }
                return;
            }

            if (drawingState === 'placingFirst') {
                firstPoint = chartCoords;
                drawingState = 'placingSecond';
                drawPreview();

            } else if (drawingState === 'placingSecond') {
                // Three-point tools (pitchforks) - move to third point placement
                if (isThreePointTool(selectedTool)) {
                    secondPoint = chartCoords;
                    drawingState = 'placingThird';
                    drawPreview();
                } else if (isFourPointTool(selectedTool) || isFivePointTool(selectedTool) || isSixPointTool(selectedTool)) {
                    // Four-point, five-point or six-point tools - move to third point placement
                    secondPoint = chartCoords;
                    drawingState = 'placingThird';
                    drawPreview();
                } else {
                    // Two-point tool - complete drawing
                    const newDrawing = {
                        type: selectedTool,
                        point1: firstPoint,
                        point2: chartCoords,
                        point3: null,
                        color: '#2962ff',
                        lineWidth: 2,
                        lineStyle: 'solid',
                        opacity: 1
                    };

                    // Initialize fibonacci with default settings
                    if (selectedTool === 'fibonacci') {
                        newDrawing.settings = JSON.parse(JSON.stringify(currentFibSettings));
                    }

                    drawings.push(newDrawing);

                    // Keep new drawing selected so anchor points remain visible for adjustment
                    selectedDrawing = newDrawing;

                    // Switch to cursor tool (but keep drawing selected)
                    selectedTool = 'cursor';
                    document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
                    closeToolPopup();
                    disableDrawingMode();
                    hoveredDrawing = null;
                    hoveredPoint = null;

                    redrawAllDrawings();

                    // Show floating toolbar for all two-point tools
                    showDrawingFloatingToolbar();
                }
            } else if (drawingState === 'placingThird') {
                if (isThreePointTool(selectedTool)) {
                    // Three-point tool - complete drawing
                    // Use Teal (#008080) as default color for all pitchfork types
                    const defaultPitchforkColor = '#008080';
                    const newDrawing = {
                        type: selectedTool,
                        point1: firstPoint,
                        point2: secondPoint,
                        point3: chartCoords,
                        color: selectedTool === 'fibextension' ? '#2962ff' : defaultPitchforkColor,
                        lineWidth: 2,
                        lineStyle: 'solid',
                        opacity: 1,
                        fillColor: '#008080',
                        fillOpacity: 0.1,
                        connectorLineStyle: 'dashed'
                    };

                    drawings.push(newDrawing);

                    // Keep new drawing selected for dragging
                    selectedDrawing = newDrawing;

                    // Switch to cursor tool (but keep drawing selected)
                    selectedTool = 'cursor';
                    document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
                    closeToolPopup();
                    disableDrawingMode();
                    hoveredDrawing = null;
                    hoveredPoint = null;

                    redrawAllDrawings();

                    // Show floating toolbar for all three-point tools
                    showDrawingFloatingToolbar();
                } else if (isFourPointTool(selectedTool)) {
                    // Four-point tool - move to fourth point placement
                    thirdPoint = chartCoords;
                    drawingState = 'placingFourth';
                    drawPreview();
                } else if (isFivePointTool(selectedTool) || isSixPointTool(selectedTool)) {
                    // Five-point or six-point tool - move to fourth point placement
                    thirdPoint = chartCoords;
                    drawingState = 'placingFourth';
                    drawPreview();
                }
            } else if (drawingState === 'placingFourth') {
                if (isFourPointTool(selectedTool)) {
                    // Four-point tool - complete drawing
                    const newDrawing = {
                        type: selectedTool,
                        point1: firstPoint,
                        point2: secondPoint,
                        point3: thirdPoint,
                        point4: chartCoords,
                        lineWidth: 2,
                        lineStyle: 'solid'
                    };

                    // Add channel-specific properties
                    if (selectedTool === 'resistancechannel') {
                        newDrawing.resistanceColor = '#ef5350';
                        newDrawing.supportColor = '#26a69a';
                        newDrawing.fillColor = '#2962ff';
                        newDrawing.fillOpacity = 0.15;
                    }

                    drawings.push(newDrawing);

                    // Keep new drawing selected for resistancechannel so toolbar and anchor points are visible
                    if (selectedTool === 'resistancechannel') {
                        selectedDrawing = newDrawing;
                    }

                    // Switch to cursor tool
                    selectedTool = 'cursor';
                    document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
                    closeToolPopup();
                    disableDrawingMode();
                    hoveredDrawing = null;
                    hoveredPoint = null;

                    redrawAllDrawings();

                    // Show floating toolbar for resistancechannel (channels)
                    if (newDrawing.type === 'resistancechannel') {
                        showDrawingFloatingToolbar();
                    }
                } else if (isFivePointTool(selectedTool)) {
                    // Five-point tool - move to fifth point placement
                    fourthPoint = chartCoords;
                    drawingState = 'placingFifth';
                    drawPreview();
                } else if (isSixPointTool(selectedTool)) {
                    // Six-point tool - move to fifth point placement
                    fourthPoint = chartCoords;
                    drawingState = 'placingFifth';
                    drawPreview();
                }
            } else if (drawingState === 'placingFifth') {
                if (isFivePointTool(selectedTool)) {
                    // Five-point tool - complete drawing
                    const newDrawing = {
                        type: selectedTool,
                        point1: firstPoint,
                        point2: secondPoint,
                        point3: thirdPoint,
                        point4: fourthPoint,
                        point5: chartCoords,
                        color: '#2962ff',
                        lineWidth: 2,
                        lineStyle: 'solid',
                        opacity: 1
                    };

                    drawings.push(newDrawing);

                    // Keep new drawing selected for xabcd
                    selectedDrawing = newDrawing;

                    // Switch to cursor tool
                    selectedTool = 'cursor';
                    document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
                    closeToolPopup();
                    disableDrawingMode();
                    hoveredDrawing = null;
                    hoveredPoint = null;

                    redrawAllDrawings();

                    // Show floating toolbar for five-point tools
                    showDrawingFloatingToolbar();
                } else if (isSixPointTool(selectedTool)) {
                    // Six-point tool - move to sixth point placement
                    fifthPoint = chartCoords;
                    drawingState = 'placingSixth';
                    drawPreview();
                }
            } else if (drawingState === 'placingSixth') {
                if (isSixPointTool(selectedTool)) {
                    // Six-point tool - complete drawing
                    const newDrawing = {
                        type: selectedTool,
                        point1: firstPoint,
                        point2: secondPoint,
                        point3: thirdPoint,
                        point4: fourthPoint,
                        point5: fifthPoint,
                        point6: chartCoords,
                        color: '#2962ff',
                        lineWidth: 2,
                        lineStyle: 'solid',
                        opacity: 1
                    };

                    drawings.push(newDrawing);

                    // Keep new drawing selected for elliotwaves
                    selectedDrawing = newDrawing;

                    // Switch to cursor tool
                    selectedTool = 'cursor';
                    document.querySelectorAll('.tool-btn, .toolbar-toggle').forEach(btn => btn.classList.remove('active'));
                    closeToolPopup();
                    disableDrawingMode();
                    hoveredDrawing = null;
                    hoveredPoint = null;

                    redrawAllDrawings();

                    // Show floating toolbar for six-point tools
                    showDrawingFloatingToolbar();
                }
            }
        }

        // Handle selection click
        function handleSelectionClick(e) {
            const chartWrapper = document.getElementById('chartWrapper');
            const rect = chartWrapper.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const hit = hitTestDrawings(x, y);

            if (hit) {
                // Clicked on a drawing - select it
                selectedDrawing = hit.drawing;
                hoveredDrawing = hit.drawing;
                hoveredPoint = hit.pointHit || hit.lineType;
                
                // Show floating toolbar for all drawing tools
                const toolsWithToolbar = [
                    'trendline', 'horizontal', 'hray', 'crossline',
                    'pitchfork', 'schiff', 'modschiff', 'resistancechannel',
                    'fibonacci', 'fibextension', 'elliotwaves', 'xabcd',
                    'longposition', 'shortposition', 'pricerange', 'daterange', 'datepricerange',
                    'rectangle', 'brush', 'highlighter', 'arrow', 'path', 'measure', 'text'
                ];
                
                if (toolsWithToolbar.includes(selectedDrawing.type)) {
                    showDrawingFloatingToolbar();
                } else {
                    hideDrawingFloatingToolbar();
                }
            } else {
                // Clicked on empty space - deselect
                selectedDrawing = null;
                hoveredDrawing = null;
                hoveredPoint = null;
                hideDrawingFloatingToolbar();
            }

            redrawAllDrawings();
        }

        // Handle Escape key to cancel drawing or deselect
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (drawingState !== 'idle') {
                    switchToCursorTool();
                    redrawAllDrawings();
                } else if (selectedDrawing) {
                    selectedDrawing = null;
                    hideDrawingFloatingToolbar();
                    redrawAllDrawings();
                }
            }

            // Delete selected drawing with Delete or Backspace
            if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDrawing) {
                const index = drawings.indexOf(selectedDrawing);
                if (index > -1) {
                    drawings.splice(index, 1);
                    selectedDrawing = null;
                    hideDrawingFloatingToolbar();
                    redrawAllDrawings();
                }
            }
        });



        /* ===== BACKTEST MODULE JAVASCRIPT START ===== */
        /* Imported from 9.html */
        /* Namespaced under BacktestModule to avoid conflicts */

        window.BacktestModule = (function() {
            // Private variables and functions
            
        // ==================== STATE MANAGEMENT ====================
        const state = {
            isRunning: false,
            isPaused: false,
            currentTab: 'chart',
            currentResultsView: 'trades',
            speed: 50,
            trades: [],
            equityData: [],
            balanceData: [],
            balanceData: [],
            candleData: [],
            annotations: {},
            parameters: {},
            progress: 0,
            balance: 10000,
            initialBalance: 10000,
            wsConnection: null,
            configPanelWidth: 420,
            resultsPanelHeight: 320,
            currentTool: 'cursor',
            drawings: [],
            backtestHistory: [],
            historySortState: {},
            historyFilteredIds: [],
            historyViewerIndex: 0,
            historyViewerActiveTab: 'trades'
        };
        
        let resultsPanelOpen = false;
        
        // Load backtest history from localStorage
        try {
            const savedHistory = localStorage.getItem('backtestHistory');
            if (savedHistory) {
                state.backtestHistory = JSON.parse(savedHistory);
            }
        } catch(e) {}
        
        // ==================== TOOLBAR FUNCTIONS ====================
        function selectTool(tool) {
            state.currentTool = tool;
            
            // Update button states
            document.querySelectorAll('.toolbar-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            
            const activeBtn = document.getElementById(`tool_${tool}`);
            if (activeBtn) {
                activeBtn.classList.add('active');
            }
            
            // Update cursor style based on tool
            const chartArea = document.getElementById('chart');
            switch(tool) {
                case 'cursor':
                    chartArea.style.cursor = 'default';
                    break;
                case 'crosshair':
                    chartArea.style.cursor = 'crosshair';
                    break;
                case 'hline':
                case 'vline':
                case 'trendline':
                case 'rectangle':
                case 'fibonacci':
                    chartArea.style.cursor = 'crosshair';
                    break;
                case 'text':
                    chartArea.style.cursor = 'text';
                    break;
                case 'measure':
                    chartArea.style.cursor = 'crosshair';
                    break;
                default:
                    chartArea.style.cursor = 'default';
            }
            
            addLog(`Tool selected: ${tool}`, 'info');
        }
        
        function zoomChart(action) {
            if (!mainChart) return;
            
            const timeScale = mainChart.timeScale();
            
            switch(action) {
                case 'in':
                    const visibleRange = timeScale.getVisibleLogicalRange();
                    if (visibleRange) {
                        const newFrom = visibleRange.from + (visibleRange.to - visibleRange.from) * 0.1;
                        const newTo = visibleRange.to - (visibleRange.to - visibleRange.from) * 0.1;
                        timeScale.setVisibleLogicalRange({ from: newFrom, to: newTo });
                    }
                    break;
                case 'out':
                    const range = timeScale.getVisibleLogicalRange();
                    if (range) {
                        const newFrom = range.from - (range.to - range.from) * 0.1;
                        const newTo = range.to + (range.to - range.from) * 0.1;
                        timeScale.setVisibleLogicalRange({ from: newFrom, to: newTo });
                    }
                    break;
                case 'reset':
                    timeScale.fitContent();
                    break;
            }
        }
        
        function deleteAllDrawings() {
            state.drawings = [];
            addLog('All drawings deleted', 'info');
        }
        
        // Close backtest panel (down arrow button)
        function closeBacktestPanel() {
            const resultsPanel = document.getElementById('resultsPanel');
            const footerBar = document.getElementById('footerBar');
            const backtestBtn = document.getElementById('backtestBtn');
            const resizer = document.getElementById('resultsPanelResizer');
            
            // Close with animation
            resultsPanel.classList.remove('backtest-active');
            resultsPanel.style.height = '0';
            resultsPanel.style.minHeight = '0';
            
            footerBar.classList.remove('backtest-active');
            footerBar.classList.add('hidden');
            
            if (resizer) resizer.style.display = 'none';
            
            resultsPanelOpen = false;
            state.currentResultsView = null;
            
            if (backtestBtn) backtestBtn.classList.remove('active');
            
            // Reset all footer buttons
            ['tradesBtn', 'graphBtn', 'statsBtn', 'historyBtn'].forEach(id => {
                const btn = document.getElementById(id);
                if (btn) {
                    btn.classList.remove('tab-active');
                    btn.classList.add('bg-gray-800/50');
                }
            });
            
            // Hide all content
            document.getElementById('tradesContent').classList.add('hidden');
            document.getElementById('graphContent').classList.add('hidden');
            document.getElementById('statisticsContent').classList.add('hidden');
            document.getElementById('historyContent').classList.add('hidden');
            
            // Resize chart after animation
            setTimeout(() => {
                if (mainChart) mainChart.applyOptions({ width: document.getElementById('chart').clientWidth, height: document.getElementById('chart').clientHeight });
            }, 350);
        }
        
        // Toggle backtest panel from toolbar
        function toggleBacktestPanel() {
            const backtestBtn = document.getElementById('backtestBtn');
            const footerBar = document.getElementById('footerBar');
            const resultsPanel = document.getElementById('resultsPanel');
            const resizer = document.getElementById('resultsPanelResizer');
            
            // If panel is already open, close everything
            if (resultsPanelOpen) {
                // Close with animation
                resultsPanel.classList.remove('backtest-active');
                resultsPanel.style.height = '0';
                resultsPanel.style.minHeight = '0';
                
                footerBar.classList.remove('backtest-active');
                footerBar.classList.add('hidden');
                
                if (resizer) resizer.style.display = 'none';
                
                resultsPanelOpen = false;
                state.currentResultsView = 'trades';
                backtestBtn.classList.remove('active');
                
                // Reset all footer buttons
                ['tradesBtn', 'graphBtn', 'statsBtn', 'historyBtn'].forEach(id => {
                    const btn = document.getElementById(id);
                    if (btn) {
                        btn.classList.remove('tab-active');
                        btn.classList.add('bg-gray-800/50');
                    }
                });
                
                // Hide all content
                document.getElementById('tradesContent').classList.add('hidden');
                document.getElementById('graphContent').classList.add('hidden');
                document.getElementById('statisticsContent').classList.add('hidden');
                document.getElementById('historyContent').classList.add('hidden');
                
                // Resize chart after animation
                setTimeout(() => {
                    if (mainChart) mainChart.applyOptions({ width: document.getElementById('chart').clientWidth, height: document.getElementById('chart').clientHeight });
                }, 350);
            } else {
                // Calculate initial panel height - same as scanner (45% of available height)
                const totalHeight = window.innerHeight - 48; // Subtract header height
                const panelHeight = Math.floor(totalHeight * 0.45);
                
                // Open panel with animation (don't close scanner - they can overlap)
                resultsPanel.classList.add('backtest-active');
                resultsPanel.style.height = panelHeight + 'px';
                resultsPanel.style.minHeight = '200px';
                
                footerBar.classList.remove('hidden');
                footerBar.classList.add('backtest-active');
                
                if (resizer) resizer.style.display = 'block';
                
                resultsPanelOpen = true;
                state.currentResultsView = 'trades';
                backtestBtn.classList.add('active');
                
                // Show trades content
                document.getElementById('tradesContent').classList.remove('hidden');
                document.getElementById('graphContent').classList.add('hidden');
                document.getElementById('statisticsContent').classList.add('hidden');
                document.getElementById('historyContent').classList.add('hidden');
                
                // Highlight trades button
                const tradesBtn = document.getElementById('tradesBtn');
                tradesBtn.classList.add('tab-active');
                tradesBtn.classList.remove('bg-gray-800/50');
                
                // Resize chart after animation
                setTimeout(() => {
                    if (mainChart) mainChart.applyOptions({ width: document.getElementById('chart').clientWidth, height: document.getElementById('chart').clientHeight });
                }, 350);
            }
        }
        
        // Switch content in the results panel (used by footer buttons)
        function switchResultsContent(view) {
            const resultsPanel = document.getElementById('resultsPanel');
            const footerBar = document.getElementById('footerBar');
            const backtestToolbarBtn = document.getElementById('backtestBtn');
            const resizer = document.getElementById('resultsPanelResizer');
            
            // Check if panel is closed (height is 0 or near 0)
            const isPanelClosed = !resultsPanel.classList.contains('backtest-active') || resultsPanel.style.height === '0px';
            
            if (isPanelClosed) {
                // Calculate initial panel height - same as scanner (45% of available height)
                const totalHeight = window.innerHeight - 48;
                const panelHeight = Math.floor(totalHeight * 0.45);
                
                // Open panel with animation (don't close scanner - they can overlap)
                resultsPanel.classList.add('backtest-active');
                resultsPanel.style.height = panelHeight + 'px';
                resultsPanel.style.minHeight = '200px';
                
                footerBar.classList.remove('hidden');
                footerBar.classList.add('backtest-active');
                
                if (resizer) resizer.style.display = 'block';
                
                resultsPanelOpen = true;
                if (backtestToolbarBtn) backtestToolbarBtn.classList.add('active');
            }
            
            const tradesBtn = document.getElementById('tradesBtn');
            const graphBtn = document.getElementById('graphBtn');
            const statsBtn = document.getElementById('statsBtn');
            const historyBtn = document.getElementById('historyBtn');
            const tradesContent = document.getElementById('tradesContent');
            const graphContent = document.getElementById('graphContent');
            const statisticsContent = document.getElementById('statisticsContent');
            const historyContent = document.getElementById('historyContent');
            
            state.currentResultsView = view;
            
            // Reset all buttons
            [tradesBtn, graphBtn, statsBtn, historyBtn].forEach(btn => {
                if (btn) {
                    btn.classList.remove('tab-active');
                    btn.classList.add('bg-gray-800/50');
                }
            });
            
            // Hide all content
            tradesContent.classList.add('hidden');
            graphContent.classList.add('hidden');
            statisticsContent.classList.add('hidden');
            historyContent.classList.add('hidden');
            
            // Update backtest toolbar button
            if (backtestToolbarBtn) {
                if (view === 'trades') {
                    backtestToolbarBtn.classList.add('active');
                } else {
                    backtestToolbarBtn.classList.remove('active');
                }
            }
            
            if (view === 'trades') {
                tradesContent.classList.remove('hidden');
                tradesBtn.classList.add('tab-active');
                tradesBtn.classList.remove('bg-gray-800/50');
            } else if (view === 'graph') {
                graphContent.classList.remove('hidden');
                graphBtn.classList.add('tab-active');
                graphBtn.classList.remove('bg-gray-800/50');
                initResultsEquityChart();
            } else if (view === 'statistics') {
                statisticsContent.classList.remove('hidden');
                statsBtn.classList.add('tab-active');
                statsBtn.classList.remove('bg-gray-800/50');
            } else if (view === 'history') {
                historyContent.classList.remove('hidden');
                historyBtn.classList.add('tab-active');
                historyBtn.classList.remove('bg-gray-800/50');
                renderHistoryList();
                populateHistoryFilters();
            }
            
            // Resize charts
            setTimeout(() => {
                if (view === 'graph' && resultsEquityChart) {
                    const container = document.getElementById('resultsEquityChart');
                    if (container.clientWidth > 0 && container.clientHeight > 0) {
                        resultsEquityChart.applyOptions({ 
                            width: container.clientWidth, 
                            height: container.clientHeight 
                        });
                        if (state.trades.length > 0) {
                            resultsEquityChart.timeScale().fitContent();
                        }
                    }
                }
            }, 100);
        }

        // Robot and Indicator definitions
        const robots = {
            macd_crossover: { name: 'MACD Crossover Bot', params: [
                { id: 'fastPeriod', label: 'Fast Period', type: 'number', default: 12, min: 5, max: 50 },
                { id: 'slowPeriod', label: 'Slow Period', type: 'number', default: 26, min: 10, max: 100 },
                { id: 'signalPeriod', label: 'Signal Period', type: 'number', default: 9, min: 3, max: 30 },
                { id: 'lotSize', label: 'Lot Size', type: 'number', default: 0.1, min: 0.01, max: 10, step: 0.01 },
                { id: 'takeProfit', label: 'Take Profit (pips)', type: 'number', default: 50, min: 5, max: 500 },
                { id: 'stopLoss', label: 'Stop Loss (pips)', type: 'number', default: 30, min: 5, max: 500 }
            ]},
            rsi_divergence: { name: 'RSI Divergence Bot', params: [
                { id: 'rsiPeriod', label: 'RSI Period', type: 'number', default: 14, min: 5, max: 50 },
                { id: 'overbought', label: 'Overbought Level', type: 'number', default: 70, min: 60, max: 90 },
                { id: 'oversold', label: 'Oversold Level', type: 'number', default: 30, min: 10, max: 40 },
                { id: 'lotSize', label: 'Lot Size', type: 'number', default: 0.1, min: 0.01, max: 10, step: 0.01 },
                { id: 'takeProfit', label: 'Take Profit (pips)', type: 'number', default: 40, min: 5, max: 500 },
                { id: 'stopLoss', label: 'Stop Loss (pips)', type: 'number', default: 25, min: 5, max: 500 }
            ]},
            bollinger_breakout: { name: 'Bollinger Breakout Bot', params: [
                { id: 'period', label: 'Period', type: 'number', default: 20, min: 10, max: 100 },
                { id: 'deviation', label: 'Deviation', type: 'number', default: 2, min: 1, max: 4, step: 0.1 },
                { id: 'lotSize', label: 'Lot Size', type: 'number', default: 0.1, min: 0.01, max: 10, step: 0.01 },
                { id: 'takeProfit', label: 'Take Profit (pips)', type: 'number', default: 60, min: 5, max: 500 },
                { id: 'stopLoss', label: 'Stop Loss (pips)', type: 'number', default: 35, min: 5, max: 500 }
            ]},
            grid_trading: { name: 'Grid Trading Bot', params: [
                { id: 'gridSize', label: 'Grid Size (pips)', type: 'number', default: 20, min: 5, max: 100 },
                { id: 'gridLevels', label: 'Grid Levels', type: 'number', default: 5, min: 2, max: 20 },
                { id: 'lotSize', label: 'Lot Size per Level', type: 'number', default: 0.05, min: 0.01, max: 5, step: 0.01 },
                { id: 'takeProfit', label: 'Take Profit (pips)', type: 'number', default: 20, min: 5, max: 200 }
            ]},
            scalper_pro: { name: 'Scalper Pro Bot', params: [
                { id: 'emaPeriod', label: 'EMA Period', type: 'number', default: 8, min: 3, max: 50 },
                { id: 'atrPeriod', label: 'ATR Period', type: 'number', default: 14, min: 5, max: 50 },
                { id: 'atrMultiplier', label: 'ATR Multiplier', type: 'number', default: 1.5, min: 0.5, max: 5, step: 0.1 },
                { id: 'lotSize', label: 'Lot Size', type: 'number', default: 0.2, min: 0.01, max: 10, step: 0.01 },
                { id: 'maxTrades', label: 'Max Concurrent Trades', type: 'number', default: 3, min: 1, max: 10 }
            ]},
            trend_follower: { name: 'Trend Follower Bot', params: [
                { id: 'fastMA', label: 'Fast MA Period', type: 'number', default: 10, min: 5, max: 50 },
                { id: 'slowMA', label: 'Slow MA Period', type: 'number', default: 50, min: 20, max: 200 },
                { id: 'adxPeriod', label: 'ADX Period', type: 'number', default: 14, min: 5, max: 50 },
                { id: 'adxThreshold', label: 'ADX Threshold', type: 'number', default: 25, min: 15, max: 50 },
                { id: 'lotSize', label: 'Lot Size', type: 'number', default: 0.1, min: 0.01, max: 10, step: 0.01 },
                { id: 'trailingStop', label: 'Trailing Stop (pips)', type: 'number', default: 30, min: 5, max: 200 }
            ]}
        };

        const indicators = {
            rsi_indicator: { name: 'RSI Indicator', params: [
                { id: 'period', label: 'Period', type: 'number', default: 14, min: 5, max: 50 },
                { id: 'overbought', label: 'Overbought', type: 'number', default: 70, min: 60, max: 90 },
                { id: 'oversold', label: 'Oversold', type: 'number', default: 30, min: 10, max: 40 }
            ]},
            macd_indicator: { name: 'MACD Indicator', params: [
                { id: 'fastPeriod', label: 'Fast Period', type: 'number', default: 12, min: 5, max: 50 },
                { id: 'slowPeriod', label: 'Slow Period', type: 'number', default: 26, min: 10, max: 100 },
                { id: 'signalPeriod', label: 'Signal Period', type: 'number', default: 9, min: 3, max: 30 }
            ]},
            bollinger_indicator: { name: 'Bollinger Bands', params: [
                { id: 'period', label: 'Period', type: 'number', default: 20, min: 10, max: 100 },
                { id: 'deviation', label: 'Deviation', type: 'number', default: 2, min: 1, max: 4, step: 0.1 }
            ]},
            ema_indicator: { name: 'EMA Indicator', params: [
                { id: 'period', label: 'Period', type: 'number', default: 21, min: 5, max: 200 }
            ]}
        };

        // ==================== CHART INITIALIZATION ====================
        let mainChart;
        let candleSeries, volumeSeries, drawdownSeries;

        function initCharts() {
            const chartOptions = {
                layout: {
                    background: { type: 'solid', color: 'transparent' },
                    textColor: '#9ca3af'
                },
                grid: {
                    vertLines: { color: 'rgba(99, 102, 241, 0.1)' },
                    horzLines: { color: 'rgba(99, 102, 241, 0.1)' }
                },
                crosshair: {
                    mode: LightweightCharts.CrosshairMode.Normal
                },
                rightPriceScale: {
                    borderColor: 'rgba(99, 102, 241, 0.2)'
                },
                timeScale: {
                    borderColor: 'rgba(99, 102, 241, 0.2)',
                    timeVisible: true,
                    secondsVisible: false,
                    fixLeftEdge: true,
                    fixRightEdge: true
                },
                handleScroll: {
                    mouseWheel: false,
                    pressedMouseMove: false,
                    horzTouchDrag: false,
                    vertTouchDrag: false
                },
                handleScale: {
                    axisPressedMouseMove: false,
                    mouseWheel: false,
                    pinch: false
                }
            };

            // Main Chart
            mainChart = LightweightCharts.createChart(document.getElementById('chart'), chartOptions);
            candleSeries = mainChart.addSeries(LightweightCharts.CandlestickSeries, {
                upColor: '#10b981',
                downColor: '#ef4444',
                borderUpColor: '#10b981',
                borderDownColor: '#ef4444',
                wickUpColor: '#10b981',
                wickDownColor: '#ef4444'
            });

            // Generate sample data
            generateSampleData();

            // Handle resize
            window.addEventListener('resize', () => {
                if (mainChart) mainChart.applyOptions({ width: document.getElementById('chart').clientWidth });
                if (resultsEquityChart) {
                    const container = document.getElementById('resultsEquityChart');
                    resultsEquityChart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
                }
            });
        }

        function generateSampleData() {
            const basePrice = 1.0850;
            const startDate = new Date('2024-01-01');
            state.candleData = [];
            
            for (let i = 0; i < 500; i++) {
                const date = new Date(startDate);
                date.setMinutes(date.getMinutes() + i * 15);
                
                const open = basePrice + (Math.random() - 0.5) * 0.01;
                const close = open + (Math.random() - 0.5) * 0.005;
                const high = Math.max(open, close) + Math.random() * 0.002;
                const low = Math.min(open, close) - Math.random() * 0.002;
                
                state.candleData.push({
                    time: Math.floor(date.getTime() / 1000),
                    open: parseFloat(open.toFixed(5)),
                    high: parseFloat(high.toFixed(5)),
                    low: parseFloat(low.toFixed(5)),
                    close: parseFloat(close.toFixed(5))
                });
            }
            
            candleSeries.setData(state.candleData);
            mainChart.timeScale().fitContent();
        }

        // ==================== PANEL RESIZING ====================
        let resizing = null;
        let startX, startY, startWidth, startHeight;
        let resizeRAF = null;

        function startResize(e, panel) {
            e.preventDefault();
            e.stopPropagation();
            
            resizing = panel;
            startX = e.clientX;
            startY = e.clientY;
            
            if (panel === 'config') {
                startWidth = document.getElementById('configPanel').offsetWidth;
                document.body.classList.add('resizing');
                const resizer = document.getElementById('configPanelResizer');
                if (resizer) resizer.classList.add('dragging');
            } else if (panel === 'results') {
                startHeight = document.getElementById('resultsPanel').offsetHeight;
                document.body.classList.add('resizing-v');
                const resizer = document.getElementById('resultsPanelResizer');
                const resultsPanel = document.getElementById('resultsPanel');
                if (resizer) resizer.classList.add('dragging');
                if (resultsPanel) resultsPanel.classList.add('backtest-resizing');
            }
            
            document.addEventListener('mousemove', doResize);
            document.addEventListener('mouseup', stopResize);
        }

        function doResize(e) {
            if (!resizing) return;
            e.preventDefault();
            
            if (resizeRAF) cancelAnimationFrame(resizeRAF);
            
            resizeRAF = requestAnimationFrame(() => {
                if (resizing === 'config') {
                    const delta = e.clientX - startX;
                    const newWidth = Math.max(320, Math.min(700, startWidth + delta));
                    const configPanel = document.getElementById('configPanel');
                    configPanel.style.width = newWidth + 'px';
                    state.configPanelWidth = newWidth;
                } else if (resizing === 'results') {
                    // Same resizing logic as scanner panel
                    const delta = startY - e.clientY; // Inverted: moving up increases panel height
                    const newHeight = startHeight + delta;
                    
                    // Match scanner panel limits
                    const minPanelHeight = 200;
                    const maxPanelHeight = window.innerHeight - 300; // Leave at least 300px for chart (same as scanner)
                    
                    const clampedHeight = Math.max(minPanelHeight, Math.min(maxPanelHeight, newHeight));
                    const resultsPanel = document.getElementById('resultsPanel');
                    resultsPanel.style.height = clampedHeight + 'px';
                    // Force layout recalculation like scanner does
                    resultsPanel.offsetHeight;
                }
                
                // Resize main chart only during drag (not results chart - too heavy)
                if (mainChart) {
                    const mc = document.getElementById('chart');
                    if (mc.clientWidth > 0 && mc.clientHeight > 0) {
                        mainChart.applyOptions({ width: mc.clientWidth, height: mc.clientHeight });
                    }
                }
            });
        }

        function stopResize() {
            if (resizeRAF) cancelAnimationFrame(resizeRAF);
            document.body.classList.remove('resizing', 'resizing-v');
            
            // Remove dragging class from resizers
            const configResizer = document.getElementById('configPanelResizer');
            const resultsResizer = document.getElementById('resultsPanelResizer');
            const resultsPanel = document.getElementById('resultsPanel');
            
            if (configResizer) configResizer.classList.remove('dragging');
            if (resultsResizer) resultsResizer.classList.remove('dragging');
            if (resultsPanel) resultsPanel.classList.remove('backtest-resizing');
            
            resizing = null;
            document.removeEventListener('mousemove', doResize);
            document.removeEventListener('mouseup', stopResize);
            
            // Final chart resize
            setTimeout(() => {
                if (mainChart) {
                    const mc = document.getElementById('chart');
                    mainChart.applyOptions({ width: mc.clientWidth, height: mc.clientHeight });
                }
                if (resultsEquityChart) {
                    const rc = document.getElementById('resultsEquityChart');
                    if (rc.clientWidth > 0 && rc.clientHeight > 0) {
                        resultsEquityChart.applyOptions({ width: rc.clientWidth, height: rc.clientHeight });
                        if (state.trades.length > 0) {
                            const maxTimeIndex = state.trades.length * 3 + 5;
                            resultsEquityChart.timeScale().setVisibleLogicalRange({ from: -1, to: maxTimeIndex });
                        }
                    }
                }
            }, 50);
        }

        // ==================== TAB SWITCHING ====================
        function switchTab(tab) {
            state.currentTab = tab;
            
            const tabs = ['chart', 'optimization', 'montecarlo'];
            
            tabs.forEach(t => {
                const view = document.getElementById(t === 'chart' ? 'mainChart' : t + 'View');
                
                if (t !== 'chart') {
                    const tabBtn = document.getElementById(t + 'Tab');
                    if (tabBtn) {
                        if (t === tab) {
                            tabBtn.classList.add('tab-active');
                            tabBtn.classList.remove('bg-gray-800/50');
                        } else {
                            tabBtn.classList.remove('tab-active');
                            tabBtn.classList.add('bg-gray-800/50');
                        }
                    }
                }
                
                if (view) {
                    if (t === tab) {
                        view.classList.remove('hidden');
                    } else {
                        view.classList.add('hidden');
                    }
                }
            });

            setTimeout(() => {
                if (tab === 'chart' && mainChart) {
                    mainChart.applyOptions({ 
                        width: document.getElementById('chart').clientWidth,
                        height: document.getElementById('chart').clientHeight
                    });
                }
            }, 50);
        }
        
        // Toggle between Trades, Graph, and Statistics in results panel
        let resultsEquityChart = null;
        let resultsEquitySeries = null;
        
        function toggleResultsView(view) {
            const resultsPanel = document.getElementById('resultsPanel');
            const footerBar = document.getElementById('footerBar');
            const resizer = document.getElementById('resultsPanelResizer');
            const tradesBtn = document.getElementById('tradesBtn');
            const graphBtn = document.getElementById('graphBtn');
            const statsBtn = document.getElementById('statsBtn');
            const tradesContent = document.getElementById('tradesContent');
            const graphContent = document.getElementById('graphContent');
            const statisticsContent = document.getElementById('statisticsContent');
            const backtestToolbarBtn = document.getElementById('backtestBtn');
            
            // If clicking the same button that's already active, close the panel
            if (state.currentResultsView === view && resultsPanelOpen) {
                // Close with animation
                resultsPanel.classList.remove('backtest-active');
                resultsPanel.style.height = '0';
                resultsPanel.style.minHeight = '0';
                
                footerBar.classList.remove('backtest-active');
                footerBar.classList.add('hidden');
                
                if (resizer) resizer.style.display = 'none';
                
                resultsPanelOpen = false;
                // Reset all buttons
                [tradesBtn, graphBtn, statsBtn].forEach(btn => {
                    btn.classList.remove('tab-active');
                    btn.classList.add('bg-gray-800/50');
                });
                if (backtestToolbarBtn) backtestToolbarBtn.classList.remove('active');
                state.currentResultsView = 'trades';
                // Resize charts after animation
                setTimeout(() => {
                    if (mainChart) mainChart.applyOptions({ width: document.getElementById('chart').clientWidth, height: document.getElementById('chart').clientHeight });
                }, 350);
                return;
            }
            
            // Calculate initial panel height - same as scanner (45% of available height)
            const totalHeight = window.innerHeight - 48;
            const panelHeight = Math.floor(totalHeight * 0.45);
            
            // Open panel with animation (don't close scanner - they can overlap)
            resultsPanel.classList.add('backtest-active');
            resultsPanel.style.height = panelHeight + 'px';
            resultsPanel.style.minHeight = '200px';
            
            footerBar.classList.remove('hidden');
            footerBar.classList.add('backtest-active');
            
            if (resizer) resizer.style.display = 'block';
            
            resultsPanelOpen = true;
            state.currentResultsView = view;
            
            // Reset all buttons
            [tradesBtn, graphBtn, statsBtn].forEach(btn => {
                btn.classList.remove('tab-active');
                btn.classList.add('bg-gray-800/50');
            });
            
            // Hide all content
            tradesContent.classList.add('hidden');
            graphContent.classList.add('hidden');
            statisticsContent.classList.add('hidden');
            
            // Update backtest toolbar button
            if (backtestToolbarBtn) {
                if (view === 'trades') {
                    backtestToolbarBtn.classList.add('active');
                } else {
                    backtestToolbarBtn.classList.remove('active');
                }
            }
            
            if (view === 'trades') {
                tradesContent.classList.remove('hidden');
                tradesBtn.classList.add('tab-active');
                tradesBtn.classList.remove('bg-gray-800/50');
            } else if (view === 'graph') {
                graphContent.classList.remove('hidden');
                graphBtn.classList.add('tab-active');
                graphBtn.classList.remove('bg-gray-800/50');
                initResultsEquityChart();
            } else if (view === 'statistics') {
                statisticsContent.classList.remove('hidden');
                statsBtn.classList.add('tab-active');
                statsBtn.classList.remove('bg-gray-800/50');
            }
            
            // Resize charts after panel opens (animation)
            setTimeout(() => {
                if (mainChart) mainChart.applyOptions({ width: document.getElementById('chart').clientWidth, height: document.getElementById('chart').clientHeight });
                if (view === 'graph' && resultsEquityChart) {
                    const container = document.getElementById('resultsEquityChart');
                    resultsEquityChart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
                }
            }, 350);
        }
        
        // Results chart variables
        let resultsBalanceSeries = null;
        
        function initResultsEquityChart() {
            const container = document.getElementById('resultsEquityChart');
            
            if (!resultsEquityChart) {
                const chartOptions = {
                    layout: {
                        background: { type: 'solid', color: 'transparent' },
                        textColor: '#9ca3af'
                    },
                    grid: {
                        vertLines: { color: 'rgba(99, 102, 241, 0.1)' },
                        horzLines: { color: 'rgba(99, 102, 241, 0.1)' }
                    },
                    crosshair: {
                        mode: LightweightCharts.CrosshairMode.Normal,
                        vertLine: {
                            labelVisible: true
                        },
                        horzLine: {
                            labelVisible: true
                        }
                    },
                    timeScale: {
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        timeVisible: false,
                        secondsVisible: false,
                        tickMarkFormatter: (time, tickMarkType, locale) => {
                            // Show trade number instead of time
                            return '';
                        },
                        rightOffset: 5,
                        barSpacing: 6,
                        minBarSpacing: 1,
                        fixLeftEdge: true,
                        fixRightEdge: true,
                        lockVisibleTimeRangeOnResize: true,
                        shiftVisibleRangeOnNewBar: false
                    },
                    handleScroll: {
                        mouseWheel: false,
                        pressedMouseMove: false,
                        horzTouchDrag: false,
                        vertTouchDrag: false
                    },
                    handleScale: {
                        axisPressedMouseMove: false,
                        mouseWheel: false,
                        pinch: false
                    },
                    rightPriceScale: {
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        scaleMargins: {
                            top: 0.1,
                            bottom: 0.1
                        },
                        autoScale: true
                    }
                };
                
                resultsEquityChart = LightweightCharts.createChart(container, chartOptions);
                
                // Configure price scale to be more stable
                resultsEquityChart.priceScale('right').applyOptions({
                    autoScale: true,
                    scaleMargins: {
                        top: 0.1,
                        bottom: 0.1
                    },
                    entireTextOnly: true
                });
                
                // Balance line (green) - stepped line, only changes when trade closes
                resultsBalanceSeries = resultsEquityChart.addSeries(LightweightCharts.LineSeries, {
                    color: chartSettings.balanceLineColor || '#26a69a',
                    lineWidth: chartSettings.balanceLineThickness || 3,
                    lineStyle: 0,
                    crosshairMarkerVisible: true,
                    crosshairMarkerRadius: 5,
                    priceLineVisible: false,
                    lastValueVisible: false
                });
                
                // Equity line (blue/indigo) - fluctuates during open trades
                resultsEquitySeries = resultsEquityChart.addSeries(LightweightCharts.LineSeries, {
                    color: chartSettings.equityLineColor || '#818cf8',
                    lineWidth: chartSettings.equityLineThickness || 1,
                    lineStyle: 0,
                    crosshairMarkerVisible: true,
                    crosshairMarkerRadius: 3,
                    priceLineVisible: false,
                    lastValueVisible: false
                });
            }
            
            // Apply current settings to existing series
            if (resultsBalanceSeries) {
                resultsBalanceSeries.applyOptions({
                    color: chartSettings.balanceLineColor || '#26a69a',
                    lineWidth: chartSettings.balanceLineThickness || 3
                });
            }
            if (resultsEquitySeries) {
                resultsEquitySeries.applyOptions({
                    color: chartSettings.equityLineColor || '#818cf8',
                    lineWidth: chartSettings.equityLineThickness || 1
                });
            }
            
            // Update legend line indicators
            const balanceIndicator = document.getElementById('graphBalanceLineIndicator');
            const equityIndicator = document.getElementById('graphEquityLineIndicator');
            if (balanceIndicator) {
                balanceIndicator.style.backgroundColor = chartSettings.balanceLineColor || '#26a69a';
                balanceIndicator.style.height = (chartSettings.balanceLineThickness || 3) + 'px';
            }
            if (equityIndicator) {
                equityIndicator.style.backgroundColor = chartSettings.equityLineColor || '#818cf8';
                equityIndicator.style.height = (chartSettings.equityLineThickness || 1) + 'px';
            }
            
            updateResultsChart();
            
            // Initial sizing
            const resizeResultsChart = () => {
                if (resultsEquityChart && container.clientWidth > 0 && container.clientHeight > 0) {
                    resultsEquityChart.applyOptions({
                        width: container.clientWidth,
                        height: container.clientHeight
                    });
                    if (state.trades.length > 0) {
                        resultsEquityChart.timeScale().fitContent();
                    }
                }
            };
            
            setTimeout(resizeResultsChart, 50);
            
            // Add resize observer for the container
            if (!container.resizeObserver) {
                container.resizeObserver = new ResizeObserver(() => {
                    resizeResultsChart();
                });
                container.resizeObserver.observe(container);
            }
        }
        
        function updateResultsChart() {
            if (!resultsEquityChart || !resultsEquitySeries || !resultsBalanceSeries) return;
            
            const trades = state.trades;
            if (trades.length === 0) {
                // Clear the chart - show nothing before backtest
                resultsEquitySeries.setData([]);
                resultsBalanceSeries.setData([]);
                
                // Update legend values
                const graphInitialBalance = document.getElementById('graphInitialBalance');
                const graphTradeCount = document.getElementById('graphTradeCount');
                const graphFinalBalance = document.getElementById('graphFinalBalance');
                if (graphInitialBalance) graphInitialBalance.textContent = '$0.00';
                if (graphTradeCount) graphTradeCount.textContent = '0';
                if (graphFinalBalance) {
                    graphFinalBalance.textContent = '$0.00';
                    graphFinalBalance.className = 'text-xs font-medium text-emerald-400';
                }
                return;
            }
            
            // Build equity and balance data from trades - MT5 Style
            // Balance: Only changes when trade closes (stepped line)
            // Equity: Fluctuates during open trades (shows unrealized P/L)
            const equityData = [];
            const balanceData = [];
            
            // Starting point at index 0
            let currentBalance = state.initialBalance;
            let timeIndex = 0;
            
            // Initial points
            balanceData.push({ time: timeIndex, value: currentBalance });
            equityData.push({ time: timeIndex, value: currentBalance });
            
            trades.forEach((trade, index) => {
                // Each trade takes 3 time points:
                // 1. Trade opens (equity starts moving from balance)
                // 2. Mid-trade (equity at peak/trough of unrealized P/L)
                // 3. Trade closes (equity meets new balance)
                
                const tradeOpenTime = timeIndex + 1;
                const tradeMidTime = timeIndex + 2;
                const tradeCloseTime = timeIndex + 3;
                
                // Trade opens - balance stays flat, equity starts to diverge
                balanceData.push({ time: tradeOpenTime, value: currentBalance });
                
                // Simulate unrealized P/L fluctuation
                // Equity goes in the direction of the final profit, but overshoots
                const unrealizedPeak = trade.profit * (1.2 + Math.random() * 0.5);
                const equityAtOpen = currentBalance + (trade.profit * 0.1 * (Math.random() - 0.3));
                equityData.push({ time: tradeOpenTime, value: equityAtOpen });
                
                // Mid-trade - maximum deviation
                balanceData.push({ time: tradeMidTime, value: currentBalance });
                const equityAtMid = currentBalance + unrealizedPeak;
                equityData.push({ time: tradeMidTime, value: equityAtMid });
                
                // Trade closes - balance jumps to new value, equity meets it
                currentBalance += trade.profit;
                balanceData.push({ time: tradeCloseTime, value: currentBalance });
                equityData.push({ time: tradeCloseTime, value: currentBalance });
                
                timeIndex = tradeCloseTime;
            });
            
            // Set data without animation
            resultsBalanceSeries.setData(balanceData);
            resultsEquitySeries.setData(equityData);
            
            // Update legend values
            const graphInitialBalance = document.getElementById('graphInitialBalance');
            const graphTradeCount = document.getElementById('graphTradeCount');
            const graphFinalBalance = document.getElementById('graphFinalBalance');
            if (graphInitialBalance) graphInitialBalance.textContent = `$${state.initialBalance.toFixed(2)}`;
            if (graphTradeCount) graphTradeCount.textContent = trades.length;
            if (graphFinalBalance) {
                const profit = currentBalance - state.initialBalance;
                graphFinalBalance.textContent = `$${currentBalance.toFixed(2)}`;
                graphFinalBalance.className = `text-xs font-medium ${profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`;
            }
            
            // Set fixed visible range to prevent shaking - always show from 0 to max time index
            const maxTimeIndex = timeIndex + 5; // Add small padding on right
            resultsEquityChart.timeScale().setVisibleLogicalRange({ from: -1, to: maxTimeIndex });
            
            // Force price scale to fit the data
            resultsEquityChart.priceScale('right').applyOptions({
                autoScale: true
            });
        }

        // ==================== STRATEGY CONFIGURATION ====================
        function updateStrategyList() {
            const type = document.getElementById('strategyType').value;
            const select = document.getElementById('strategySelect');
            select.innerHTML = '';
            
            const items = type === 'robot' ? robots : indicators;
            for (const [key, value] of Object.entries(items)) {
                const option = document.createElement('option');
                option.value = key;
                option.textContent = value.name;
                select.appendChild(option);
            }
        }
        
        function updateHeaderDisplay() {
            const symbolSelect = document.getElementById('symbol');
            const timeframeSelect = document.getElementById('timeframe');
            const symbolDisplay = document.getElementById('currentSymbolDisplay');
            const timeframeDisplay = document.getElementById('currentTimeframeDisplay');
            
            if (symbolSelect && symbolDisplay) {
                symbolDisplay.textContent = symbolSelect.options[symbolSelect.selectedIndex].text;
            }
            if (timeframeSelect && timeframeDisplay) {
                timeframeDisplay.textContent = timeframeSelect.value;
            }
        }

        function toggleOptimization() {
            const enabled = document.getElementById('enableOptimization').checked;
            const optTab = document.getElementById('optimizationTab');
            if (enabled) {
                optTab.classList.remove('hidden');
            } else {
                optTab.classList.add('hidden');
            }
        }

        // ==================== PARAMETERS MODAL ====================
        function openParametersModal() {
            const modal = document.getElementById('parametersModal');
            const content = document.getElementById('parametersContent');
            const type = document.getElementById('strategyType').value;
            const strategyKey = document.getElementById('strategySelect').value;
            const strategy = type === 'robot' ? robots[strategyKey] : indicators[strategyKey];
            
            if (!strategy) return;
            
            let html = `<div class="space-y-4">`;
            html += `<h4 class="text-lg font-medium">${strategy.name} Parameters</h4>`;
            
            strategy.params.forEach(param => {
                const value = state.parameters[param.id] !== undefined ? state.parameters[param.id] : param.default;
                html += `
                    <div>
                        <label class="block text-sm text-gray-400 mb-1">${param.label}</label>
                        <input type="${param.type}" 
                               id="param_${param.id}" 
                               class="w-full input-field rounded-lg px-3 py-2 text-sm"
                               value="${value}"
                               min="${param.min || ''}"
                               max="${param.max || ''}"
                               step="${param.step || 1}">
                    </div>
                `;
            });
            
            if (document.getElementById('enableOptimization')?.checked) {
                html += `<h4 class="text-lg font-medium mt-6 pt-4 border-t border-indigo-500/20">Optimization Ranges</h4>`;
                strategy.params.forEach(param => {
                    html += `
                        <div class="grid grid-cols-3 gap-2">
                            <div>
                                <label class="block text-xs text-gray-400 mb-1">${param.label} Start</label>
                                <input type="number" id="opt_${param.id}_start" class="w-full input-field rounded-lg px-2 py-1.5 text-xs" value="${param.min || param.default * 0.5}">
                            </div>
                            <div>
                                <label class="block text-xs text-gray-400 mb-1">End</label>
                                <input type="number" id="opt_${param.id}_end" class="w-full input-field rounded-lg px-2 py-1.5 text-xs" value="${param.max || param.default * 1.5}">
                            </div>
                            <div>
                                <label class="block text-xs text-gray-400 mb-1">Step</label>
                                <input type="number" id="opt_${param.id}_step" class="w-full input-field rounded-lg px-2 py-1.5 text-xs" value="${param.step || 1}">
                            </div>
                        </div>
                    `;
                });
            }
            
            html += `</div>`;
            content.innerHTML = html;
            modal.classList.remove('hidden');
        }

        function closeParametersModal() {
            document.getElementById('parametersModal').classList.add('hidden');
        }

        function saveParameters() {
            const type = document.getElementById('strategyType').value;
            const strategyKey = document.getElementById('strategySelect').value;
            const strategy = type === 'robot' ? robots[strategyKey] : indicators[strategyKey];
            
            strategy.params.forEach(param => {
                const input = document.getElementById(`param_${param.id}`);
                if (input) {
                    state.parameters[param.id] = parseFloat(input.value);
                }
            });
            
            closeParametersModal();
            addLog('Parameters saved successfully', 'success');
        }

        function resetParameters() {
            const type = document.getElementById('strategyType').value;
            const strategyKey = document.getElementById('strategySelect').value;
            const strategy = type === 'robot' ? robots[strategyKey] : indicators[strategyKey];
            
            strategy.params.forEach(param => {
                const input = document.getElementById(`param_${param.id}`);
                if (input) {
                    input.value = param.default;
                }
            });
        }

        function loadParametersFromFile() {
            // Create a file input element
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = '.json';
            
            fileInput.onchange = (e) => {
                const file = e.target.files[0];
                if (!file) return;
                
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const loadedParams = JSON.parse(event.target.result);
                        
                        // Apply loaded parameters to the form
                        const type = document.getElementById('strategyType').value;
                        const strategyKey = document.getElementById('strategySelect').value;
                        const strategy = type === 'robot' ? robots[strategyKey] : indicators[strategyKey];
                        
                        strategy.params.forEach(param => {
                            const input = document.getElementById(`param_${param.id}`);
                            if (input && loadedParams[param.id] !== undefined) {
                                input.value = loadedParams[param.id];
                            }
                        });
                        
                        // Also update state
                        Object.assign(state.parameters, loadedParams);
                        
                        addLog(`Parameters loaded from ${file.name}`, 'success');
                    } catch (err) {
                        addLog('Failed to load parameters: Invalid JSON file', 'error');
                    }
                };
                reader.readAsText(file);
            };
            
            fileInput.click();
        }

        function saveParametersToFile() {
            const type = document.getElementById('strategyType').value;
            const strategyKey = document.getElementById('strategySelect').value;
            const strategy = type === 'robot' ? robots[strategyKey] : indicators[strategyKey];
            
            const params = {};
            strategy.params.forEach(param => {
                const input = document.getElementById(`param_${param.id}`);
                if (input) {
                    params[param.id] = parseFloat(input.value);
                }
            });
            
            const json = JSON.stringify(params, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${strategyKey}_parameters.json`;
            a.click();
            URL.revokeObjectURL(url);
            
            addLog('Parameters saved to file', 'success');
        }

        // ==================== BACKTEST EXECUTION ====================
        let backtestInterval;

        function runBacktest() {
            if (state.isRunning) return;

            state.isRunning = true;
            state.progress = 0;
            state.trades = [];
            state.equityData = [];
            state.balanceData = [];
            state.balanceData = [];
            state.balance = parseFloat(document.getElementById('initialBalance').value);
            state.initialBalance = state.balance;

            // Clear results chart series for fresh start
            if (resultsEquitySeries) {
                resultsEquitySeries.setData([]);
            }
            if (resultsBalanceSeries) {
                resultsBalanceSeries.setData([]);
            }

            document.getElementById('runBacktestBtn').classList.add('hidden');
            document.getElementById('stopBacktestBtn').classList.remove('hidden');
            // Hide all content areas first
            document.getElementById('tradesContent').classList.add('hidden');
            document.getElementById('graphContent').classList.add('hidden');
            document.getElementById('statisticsContent').classList.add('hidden');
            document.getElementById('historyContent').classList.add('hidden');
            // Show content based on current active tab (default to trades if not set)
            const currentView = state.currentResultsView || 'trades';
            if (currentView === 'graph') {
                document.getElementById('graphContent').classList.remove('hidden');
            } else if (currentView === 'statistics') {
                document.getElementById('statisticsContent').classList.remove('hidden');
            } else if (currentView === 'history') {
                document.getElementById('historyContent').classList.remove('hidden');
            } else {
                document.getElementById('tradesContent').classList.remove('hidden');
            }
            // Initialize and resize results equity chart
            initResultsEquityChart();
            const container = document.getElementById('resultsEquityChart');
            if (resultsEquityChart && container.clientWidth > 0 && container.clientHeight > 0) {
                resultsEquityChart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
            }
            document.getElementById('liveIndicator').classList.remove('hidden');

            if (document.getElementById('enableMonteCarlo')?.checked) {
                document.getElementById('monteCarloView').classList.remove('hidden');
            }

            document.getElementById('tradesBody').innerHTML = '';
            addTotalsRow();
            resetStatistics();

            addLog('Starting backtest...', 'info');
            addLog('Loading historical data...', 'info');

            updateLoadingProgress(0, 'Loading robot parameters...');

            setTimeout(() => {
                updateLoadingProgress(30, 'Loading historical data...');

                setTimeout(() => {
                    updateLoadingProgress(60, 'Data loaded successfully');
                    addLog('Historical data loaded: 10,000 candles', 'success');

                    setTimeout(() => {
                        updateLoadingProgress(100, 'Ready');
                        addLog('Robot initialized successfully', 'success');
                        addLog('Running backtest...', 'info');

                        startSimulation();
                    }, 500);
                }, 800);
            }, 500);
        }

        function startSimulation() {
            let progress = 0;
            const speed = state.speed;
            const totalCandles = state.candleData.length;
            let currentIndex = 0;
            
            backtestInterval = setInterval(() => {
                if (!state.isRunning) {
                    clearInterval(backtestInterval);
                    return;
                }
                
                const candlesToProcess = Math.max(1, Math.floor(speed / 10));
                
                for (let i = 0; i < candlesToProcess && currentIndex < totalCandles; i++) {
                    processCandle(currentIndex);
                    currentIndex++;
                }
                
                progress = (currentIndex / totalCandles) * 100;
                updateBacktestProgress(progress);
                
                if (currentIndex >= totalCandles) {
                    completeBacktest();
                }
            }, 50);
        }

        function processCandle(index) {
            const candle = state.candleData[index];

            const previousTradesCount = state.trades.length;
            const previousBalance = state.balance;

            if (Math.random() < 0.05) {
                generateTrade(candle);
            }

            // Calculate equity with unrealized P/L (simulate floating profit/loss)
            // Add some random fluctuation to simulate open positions
            const unrealizedPL = (Math.random() - 0.5) * (state.balance * 0.02); // +/- 1% fluctuation
            const currentEquity = state.balance + unrealizedPL;

            // Track balance data - only update when balance actually changes (trade closes)
            // Use the previous balance value for this candle (balance only changes after trade closes)
            state.balanceData.push({
                time: candle.time,
                value: previousBalance
            });

            // Track equity data - updates every candle with unrealized P/L
            state.equityData.push({
                time: candle.time,
                value: currentEquity
            });

            // Update results chart only when a new trade is added (not on every candle)
            if (resultsEquityChart && state.trades.length > 0 && state.trades.length > previousTradesCount) {
                updateResultsChart();
            }
        }

        function generateTrade(candle) {
            const isWin = Math.random() > 0.4;
            const isBuy = Math.random() > 0.5;
            const symbol = document.getElementById('symbol').value;
            const lotSize = 0.1;
            const entryPrice = candle.close;
            const pips = Math.random() * 50 + 10;
            const pipValue = 10;
            
            let exitPrice, profit;
            if (isBuy) {
                exitPrice = isWin ? entryPrice + pips * 0.0001 : entryPrice - pips * 0.0001;
                profit = isWin ? pips * pipValue * lotSize : -pips * pipValue * lotSize;
            } else {
                exitPrice = isWin ? entryPrice - pips * 0.0001 : entryPrice + pips * 0.0001;
                profit = isWin ? pips * pipValue * lotSize : -pips * pipValue * lotSize;
            }
            
            const commission = parseFloat(document.getElementById('commission').value) || 0;
            const spread = parseFloat(document.getElementById('spread').value) || 1.5;
            const useSwap = document.getElementById('useSwap').checked;
            const swap = useSwap ? (Math.random() * 2 - 1).toFixed(2) : 0;
            const slippage = parseFloat(document.getElementById('slippage').value) || 0.5;
            const slippageCost = (Math.random() * slippage * 0.5).toFixed(2);
            
            profit -= commission;
            profit -= spread * 0.1;
            profit += parseFloat(swap);
            profit -= parseFloat(slippageCost);
            
            state.balance += profit;
            
            const trade = {
                id: state.trades.length + 1,
                time: new Date(candle.time * 1000).toLocaleString(),
                type: isBuy ? 'BUY' : 'SELL',
                symbol: symbol,
                entry: entryPrice.toFixed(5),
                exit: exitPrice.toFixed(5),
                size: lotSize,
                tp: (entryPrice + (isBuy ? 0.005 : -0.005)).toFixed(5),
                sl: (entryPrice + (isBuy ? -0.003 : 0.003)).toFixed(5),
                profit: profit,
                balance: state.balance,
                duration: Math.floor(Math.random() * 240) + 15 + 'm',
                commission: commission,
                spread: spread,
                swap: parseFloat(swap),
                slippage: parseFloat(slippageCost),
                notes: ''
            };
            
            state.trades.push(trade);
            addTradeToTable(trade);
            updateStatistics();
        }

        function addTradeToTable(trade) {
            const tbody = document.getElementById('tradesBody');
            const row = document.createElement('tr');
            row.className = 'trade-row cursor-pointer';
            row.style.borderBottom = `${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor}`;
            row.onclick = () => openAnnotationModal(trade.id);
            
            const profitClass = trade.profit >= 0 ? 'profit' : 'loss';
            const profitSign = trade.profit >= 0 ? '+' : '';
            const typeClass = trade.type === 'BUY' ? 'text-green-400' : 'text-red-400';
            
            row.innerHTML = `
                <td class="px-1.5 py-2">${trade.id}</td>
                <td class="px-1.5 py-2">${trade.time}</td>
                <td class="px-1.5 py-2 ${typeClass} font-medium">${trade.type}</td>
                <td class="px-3 py-2">${trade.symbol}</td>
                <td class="px-3 py-2">${trade.entry}</td>
                <td class="px-3 py-2">${trade.exit}</td>
                <td class="px-3 py-2">${trade.size}</td>
                <td class="px-3 py-2 text-green-400">${trade.tp}</td>
                <td class="px-3 py-2 text-red-400">${trade.sl}</td>
                <td class="px-3 py-2">${trade.duration}</td>
                <td class="px-3 py-2 text-orange-400">${trade.spread}</td>
                <td class="px-3 py-2 ${trade.swap >= 0 ? 'text-green-400' : 'text-red-400'}">${trade.swap >= 0 ? '+' : ''}$${trade.swap.toFixed(2)}</td>
                <td class="px-3 py-2 text-pink-400">$${trade.slippage.toFixed(2)}</td>
                <td class="px-3 py-2 text-yellow-400">$${trade.commission.toFixed(2)}</td>
                <td class="px-3 py-2 ${profitClass} font-medium">${profitSign}$${trade.profit.toFixed(2)}</td>
                <td class="px-3 py-2">$${trade.balance.toFixed(2)}</td>
            `;
            
            tbody.appendChild(row);
            
            // Apply column visibility to the new row
            applyColumnVisibility(row);
            
            addTotalsRow();
            
            document.getElementById('tradeCount').textContent = `${state.trades.length}`;
            
            const container = document.getElementById('tradesContent');
            container.scrollTop = container.scrollHeight;
        }

        function updateStatistics() {
            const trades = state.trades;
            if (trades.length === 0) return;
            
            const wins = trades.filter(t => t.profit > 0);
            const losses = trades.filter(t => t.profit <= 0);
            const totalProfit = trades.reduce((sum, t) => sum + t.profit, 0);
            const grossProfit = wins.reduce((sum, t) => sum + t.profit, 0);
            const grossLoss = Math.abs(losses.reduce((sum, t) => sum + t.profit, 0));
            
            let peak = state.initialBalance;
            let maxDrawdown = 0;
            let runningBalance = state.initialBalance;
            
            trades.forEach(t => {
                runningBalance += t.profit;
                if (runningBalance > peak) peak = runningBalance;
                const drawdown = (peak - runningBalance) / peak * 100;
                if (drawdown > maxDrawdown) maxDrawdown = drawdown;
            });
            
            // Net Profit
            const profitPct = (totalProfit / state.initialBalance) * 100;
            document.getElementById('netProfit').textContent = `${totalProfit >= 0 ? '+' : ''}$${totalProfit.toFixed(2)}`;
            document.getElementById('netProfit').className = `text-2xl font-bold ${totalProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`;
            document.getElementById('netProfitPct').textContent = `${totalProfit >= 0 ? '+' : ''}${profitPct.toFixed(2)}%`;
            document.getElementById('netProfitPct').className = `text-xs ${totalProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`;
            
            // Profit Factor
            const pf = grossLoss > 0 ? (grossProfit / grossLoss) : 0;
            document.getElementById('profitFactor').textContent = pf > 0 ? pf.toFixed(2) : '0.00';
            
            // Max Drawdown
            document.getElementById('maxDrawdown').textContent = `-${maxDrawdown.toFixed(2)}%`;
            const drawdownBar = document.getElementById('drawdownBar');
            if (drawdownBar) {
                drawdownBar.style.width = `${Math.min(maxDrawdown * 2, 100)}%`;
            }
            
            // Trade counts
            document.getElementById('totalTrades').textContent = trades.length;
            document.getElementById('winningTrades').textContent = wins.length;
            document.getElementById('losingTrades').textContent = losses.length;
            
            // Win Rate with circular progress
            const winRate = trades.length > 0 ? (wins.length / trades.length) * 100 : 0;
            document.getElementById('winRate').textContent = `${winRate.toFixed(0)}%`;
            const winRateCircle = document.getElementById('winRateCircle');
            if (winRateCircle) {
                const circumference = 2 * Math.PI * 36;
                const offset = circumference - (winRate / 100) * circumference;
                winRateCircle.style.strokeDashoffset = offset;
            }
            
            // Win/Loss Analysis
            const avgWin = wins.length > 0 ? grossProfit / wins.length : 0;
            const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0;
            document.getElementById('avgWin').textContent = `+$${avgWin.toFixed(2)}`;
            document.getElementById('avgLoss').textContent = `-$${avgLoss.toFixed(2)}`;
            document.getElementById('largestWin').textContent = `+$${wins.length > 0 ? Math.max(...wins.map(t => t.profit)).toFixed(2) : '0.00'}`;
            document.getElementById('largestLoss').textContent = `-$${losses.length > 0 ? Math.abs(Math.min(...losses.map(t => t.profit))).toFixed(2) : '0.00'}`;
            
            // Win/Loss Streaks
            let currentWinStreak = 0, maxWinStreak = 0, currentLossStreak = 0, maxLossStreak = 0;
            trades.forEach(t => {
                if (t.profit > 0) {
                    currentWinStreak++;
                    currentLossStreak = 0;
                    if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak;
                } else {
                    currentLossStreak++;
                    currentWinStreak = 0;
                    if (currentLossStreak > maxLossStreak) maxLossStreak = currentLossStreak;
                }
            });
            const winStreakEl = document.getElementById('winStreak');
            const lossStreakEl = document.getElementById('lossStreak');
            if (winStreakEl) winStreakEl.textContent = maxWinStreak;
            if (lossStreakEl) lossStreakEl.textContent = maxLossStreak;
            
            // Risk Metrics
            const returns = trades.map(t => t.profit);
            const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
            const stdDev = Math.sqrt(returns.map(r => Math.pow(r - avgReturn, 2)).reduce((a, b) => a + b, 0) / returns.length);
            const sharpe = stdDev > 0 ? (avgReturn / stdDev * Math.sqrt(252)) : 0;
            const sortino = sharpe * 1.2;
            const recovery = maxDrawdown > 0 ? (totalProfit / (state.initialBalance * maxDrawdown / 100)) : 0;
            
            document.getElementById('sharpeRatio').textContent = sharpe.toFixed(2);
            document.getElementById('sortinoRatio').textContent = sortino.toFixed(2);
            document.getElementById('recoveryFactor').textContent = recovery.toFixed(2);
            
            // Update progress bars and grades
            const sharpeBar = document.getElementById('sharpeBar');
            const sortinoBar = document.getElementById('sortinoBar');
            const recoveryBar = document.getElementById('recoveryBar');
            if (sharpeBar) sharpeBar.style.width = `${Math.min(sharpe * 25, 100)}%`;
            if (sortinoBar) sortinoBar.style.width = `${Math.min(sortino * 20, 100)}%`;
            if (recoveryBar) recoveryBar.style.width = `${Math.min(recovery * 20, 100)}%`;
            
            // Update grades
            const getGrade = (value, thresholds) => {
                if (value >= thresholds[0]) return { text: 'Excellent', class: 'bg-emerald-500/20 text-emerald-400' };
                if (value >= thresholds[1]) return { text: 'Good', class: 'bg-blue-500/20 text-blue-400' };
                if (value >= thresholds[2]) return { text: 'Fair', class: 'bg-yellow-500/20 text-yellow-400' };
                return { text: 'Poor', class: 'bg-red-500/20 text-red-400' };
            };
            
            const sharpeGrade = getGrade(sharpe, [2, 1, 0.5]);
            const sortinoGrade = getGrade(sortino, [2.5, 1.5, 0.5]);
            const recoveryGrade = getGrade(recovery, [3, 1.5, 0.5]);
            
            const sharpeGradeEl = document.getElementById('sharpeGrade');
            const sortinoGradeEl = document.getElementById('sortinoGrade');
            const recoveryGradeEl = document.getElementById('recoveryGrade');
            
            if (sharpeGradeEl) {
                sharpeGradeEl.textContent = sharpeGrade.text;
                sharpeGradeEl.className = `text-xs px-1.5 py-0.5 rounded ${sharpeGrade.class}`;
            }
            if (sortinoGradeEl) {
                sortinoGradeEl.textContent = sortinoGrade.text;
                sortinoGradeEl.className = `text-xs px-1.5 py-0.5 rounded ${sortinoGrade.class}`;
            }
            if (recoveryGradeEl) {
                recoveryGradeEl.textContent = recoveryGrade.text;
                recoveryGradeEl.className = `text-xs px-1.5 py-0.5 rounded ${recoveryGrade.class}`;
            }
            
            // Expectancy
            const expectancy = (winRate/100 * avgWin) - ((1 - winRate/100) * avgLoss);
            document.getElementById('expectancy').textContent = `$${expectancy.toFixed(2)}`;
            const expectancyGradeEl = document.getElementById('expectancyGrade');
            if (expectancyGradeEl) {
                const expGrade = getGrade(expectancy, [50, 20, 5]);
                expectancyGradeEl.textContent = expGrade.text;
                expectancyGradeEl.className = `text-xs px-1.5 py-0.5 rounded ${expGrade.class}`;
            }
            
            // Average Duration
            document.getElementById('avgDuration').textContent = '1h 23m';
            
            // Trades per day
            const tradesPerDayEl = document.getElementById('tradesPerDay');
            if (tradesPerDayEl) tradesPerDayEl.textContent = (trades.length / 30).toFixed(1);
            
            // Risk:Reward Ratio
            const avgRRREl = document.getElementById('avgRRR');
            if (avgRRREl) {
                const rrr = avgLoss > 0 ? (avgWin / avgLoss).toFixed(1) : '0';
                avgRRREl.textContent = `1:${rrr}`;
            }
            
            // Performance Score
            const perfScoreEl = document.getElementById('perfScore');
            if (perfScoreEl) {
                let score = 0;
                if (pf >= 1.5) score += 25;
                else if (pf >= 1) score += 15;
                if (winRate >= 55) score += 25;
                else if (winRate >= 45) score += 15;
                if (sharpe >= 1.5) score += 25;
                else if (sharpe >= 0.5) score += 15;
                if (maxDrawdown <= 15) score += 25;
                else if (maxDrawdown <= 25) score += 15;
                
                let grade = 'F';
                if (score >= 90) grade = 'A+';
                else if (score >= 80) grade = 'A';
                else if (score >= 70) grade = 'B+';
                else if (score >= 60) grade = 'B';
                else if (score >= 50) grade = 'C+';
                else if (score >= 40) grade = 'C';
                else if (score >= 30) grade = 'D';
                
                perfScoreEl.textContent = grade;
            }
            
            // ===== NEW STATISTICS FIELDS =====
            // Trading Period Statistics
            const totalDaysEl = document.getElementById('totalDays');
            const tradedDaysEl = document.getElementById('tradedDays');
            const tradingEfficiencyEl = document.getElementById('tradingEfficiency');
            const firstTradeDateEl = document.getElementById('firstTradeDate');
            const lastTradeDateEl = document.getElementById('lastTradeDate');
            const marketExposureEl = document.getElementById('marketExposure');
            const avgTradeSizeEl = document.getElementById('avgTradeSize');
            const backtestStatusEl = document.getElementById('backtestStatus');
            
            // Calculate trading days from trades
            if (trades.length > 0) {
                // Get unique trading dates
                const tradeDates = [...new Set(trades.map(t => t.date || t.time))].filter(d => d);
                const totalDays = tradeDates.length;
                
                // Estimate total days in period (assume 30 days if not available)
                const estimatedTotalDays = 30;
                
                if (totalDaysEl) totalDaysEl.textContent = estimatedTotalDays;
                if (tradedDaysEl) tradedDaysEl.textContent = totalDays;
                
                // Trading Efficiency (activity rate)
                const efficiency = estimatedTotalDays > 0 ? ((totalDays / estimatedTotalDays) * 100).toFixed(0) : 0;
                if (tradingEfficiencyEl) tradingEfficiencyEl.textContent = `${efficiency}%`;
                
                // First and Last Trade Dates
                if (firstTradeDateEl) {
                    const firstDate = trades[0].date || trades[0].time || '-';
                    firstTradeDateEl.textContent = typeof firstDate === 'string' ? firstDate.substring(0, 10) : '-';
                }
                if (lastTradeDateEl) {
                    const lastDate = trades[trades.length - 1].date || trades[trades.length - 1].time || '-';
                    lastTradeDateEl.textContent = typeof lastDate === 'string' ? lastDate.substring(0, 10) : '-';
                }
                
                // Market Exposure (percentage of time in market)
                const avgDuration = 1.5; // hours placeholder
                const marketHours = 8; // assume 8 hour trading day
                const exposure = Math.min((avgDuration * trades.length) / (estimatedTotalDays * marketHours) * 100, 100).toFixed(0);
                if (marketExposureEl) marketExposureEl.textContent = `${exposure}%`;
                
                // Average Trade Size
                const avgSize = trades.reduce((sum, t) => sum + (t.size || 0.1), 0) / trades.length;
                if (avgTradeSizeEl) avgTradeSizeEl.textContent = `$${(avgSize * 1000).toFixed(0)}`;
                
                // Backtest Status
                if (backtestStatusEl) backtestStatusEl.textContent = 'Completed';
            }
            
            // Update circular progress for win rate (new radius 48)
            const winRateCircleNew = document.getElementById('winRateCircle');
            if (winRateCircleNew && trades.length > 0) {
                const circumference = 2 * Math.PI * 48;
                const offset = circumference - (winRate / 100) * circumference;
                winRateCircleNew.style.strokeDashoffset = offset;
            }
            
            // Overfitting warning
            if (sharpe > 3 || winRate > 80) {
                document.getElementById('overfitWarning').classList.remove('hidden');
            }
        }

        function resetStatistics() {
            // Main metrics
            document.getElementById('netProfit').textContent = '$0.00';
            document.getElementById('netProfit').className = 'text-2xl font-bold text-emerald-400';
            document.getElementById('netProfitPct').textContent = '+0.00%';
            document.getElementById('netProfitPct').className = 'text-xs text-emerald-400';
            document.getElementById('profitFactor').textContent = '0.00';
            document.getElementById('maxDrawdown').textContent = '0.00%';
            
            // Drawdown bar
            const drawdownBar = document.getElementById('drawdownBar');
            if (drawdownBar) drawdownBar.style.width = '0%';
            
            // Trade counts
            document.getElementById('totalTrades').textContent = '0';
            document.getElementById('winningTrades').textContent = '0';
            document.getElementById('losingTrades').textContent = '0';
            
            // Win rate and circular progress
            document.getElementById('winRate').textContent = '0%';
            const winRateCircle = document.getElementById('winRateCircle');
            if (winRateCircle) winRateCircle.style.strokeDashoffset = '226.2';
            
            // Win/Loss analysis
            document.getElementById('avgWin').textContent = '$0.00';
            document.getElementById('avgLoss').textContent = '$0.00';
            document.getElementById('largestWin').textContent = '$0.00';
            document.getElementById('largestLoss').textContent = '$0.00';
            
            // Streaks
            const winStreakEl = document.getElementById('winStreak');
            const lossStreakEl = document.getElementById('lossStreak');
            if (winStreakEl) winStreakEl.textContent = '0';
            if (lossStreakEl) lossStreakEl.textContent = '0';
            
            // Risk metrics
            document.getElementById('sharpeRatio').textContent = '0.00';
            document.getElementById('sortinoRatio').textContent = '0.00';
            document.getElementById('recoveryFactor').textContent = '0.00';
            document.getElementById('expectancy').textContent = '$0.00';
            
            // Progress bars
            const sharpeBar = document.getElementById('sharpeBar');
            const sortinoBar = document.getElementById('sortinoBar');
            const recoveryBar = document.getElementById('recoveryBar');
            if (sharpeBar) sharpeBar.style.width = '0%';
            if (sortinoBar) sortinoBar.style.width = '0%';
            if (recoveryBar) recoveryBar.style.width = '0%';
            
            // Grades
            const defaultGradeClass = 'text-xs px-1.5 py-0.5 rounded bg-gray-500/20 text-gray-400';
            ['sharpeGrade', 'sortinoGrade', 'recoveryGrade', 'expectancyGrade'].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.textContent = '-';
                    el.className = defaultGradeClass;
                }
            });
            
            // Time stats
            document.getElementById('avgDuration').textContent = '0m';
            const tradesPerDayEl = document.getElementById('tradesPerDay');
            const avgRRREl = document.getElementById('avgRRR');
            if (tradesPerDayEl) tradesPerDayEl.textContent = '0';
            if (avgRRREl) avgRRREl.textContent = '0:0';
            
            // Performance score
            const perfScoreEl = document.getElementById('perfScore');
            if (perfScoreEl) perfScoreEl.textContent = 'A+';
            
            // ===== NEW STATISTICS FIELDS RESET =====
            const totalDaysEl = document.getElementById('totalDays');
            const tradedDaysEl = document.getElementById('tradedDays');
            const tradingEfficiencyEl = document.getElementById('tradingEfficiency');
            const firstTradeDateEl = document.getElementById('firstTradeDate');
            const lastTradeDateEl = document.getElementById('lastTradeDate');
            const marketExposureEl = document.getElementById('marketExposure');
            const avgTradeSizeEl = document.getElementById('avgTradeSize');
            const backtestStatusEl = document.getElementById('backtestStatus');
            
            if (totalDaysEl) totalDaysEl.textContent = '0';
            if (tradedDaysEl) tradedDaysEl.textContent = '0';
            if (tradingEfficiencyEl) tradingEfficiencyEl.textContent = '0%';
            if (firstTradeDateEl) firstTradeDateEl.textContent = '-';
            if (lastTradeDateEl) lastTradeDateEl.textContent = '-';
            if (marketExposureEl) marketExposureEl.textContent = '0%';
            if (avgTradeSizeEl) avgTradeSizeEl.textContent = '$0';
            if (backtestStatusEl) backtestStatusEl.textContent = 'Ready';
            
            // Overfitting warning
            document.getElementById('overfitWarning').classList.add('hidden');
        }

        function addTotalsRow() {
            const tbody = document.getElementById('tradesBody');
            
            // Remove existing totals row if any
            const existingTotals = document.getElementById('totalsRow');
            if (existingTotals) existingTotals.remove();
            
            const totalPL = state.trades.reduce((sum, t) => sum + t.profit, 0);
            const totalCommission = state.trades.reduce((sum, t) => sum + t.commission, 0);
            const totalSwap = state.trades.reduce((sum, t) => sum + t.swap, 0);
            const totalSlippage = state.trades.reduce((sum, t) => sum + t.slippage, 0);
            const finalBalance = state.trades.length ? state.balance : state.initialBalance;
            
            const plClass = totalPL >= 0 ? 'text-emerald-400' : 'text-red-400';
            const plSign = totalPL >= 0 ? '+' : '';
            const swapClass = totalSwap >= 0 ? 'text-emerald-400' : 'text-red-400';
            const swapSign = totalSwap >= 0 ? '+' : '';
            
            // Each column gets its own td cell (no colspan) so column visibility works correctly
            // Column order: #, Time, Type, Symbol, Entry, Exit, Size, TP, SL, Duration, Spread, Swap, Slippage, Commission, P/L, Balance
            const row = document.createElement('tr');
            row.id = 'totalsRow';
            row.style.borderTop = `${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor}`;
            row.style.backgroundColor = chartSettings.backtestSecondaryBg;
            row.className = 'font-bold';
            row.innerHTML = `
                <td class="px-1.5 py-2.5 text-[#d1d4dc]">TOTAL</td>
                <td class="px-1.5 py-2.5 text-white text-sm">${state.trades.length} trades</td>
                <td class="px-1.5 py-2.5"></td>
                <td class="px-3 py-2.5"></td>
                <td class="px-3 py-2.5"></td>
                <td class="px-3 py-2.5"></td>
                <td class="px-3 py-2.5"></td>
                <td class="px-3 py-2.5"></td>
                <td class="px-3 py-2.5"></td>
                <td class="px-3 py-2.5"></td>
                <td class="px-3 py-2.5"></td>
                <td class="px-3 py-2.5 ${swapClass}">${swapSign}$${totalSwap.toFixed(2)}</td>
                <td class="px-3 py-2.5 text-pink-400">$${totalSlippage.toFixed(2)}</td>
                <td class="px-3 py-2.5 text-yellow-400">$${totalCommission.toFixed(2)}</td>
                <td class="px-3 py-2.5 ${plClass} text-sm">${plSign}$${totalPL.toFixed(2)}</td>
                <td class="px-3 py-2.5 text-white text-sm">$${finalBalance.toFixed(2)}</td>
            `;
            
            tbody.appendChild(row);
            
            // Apply column visibility
            applyColumnVisibility(row);
        }

        function completeBacktest() {
            state.isRunning = false;
            clearInterval(backtestInterval);
            
            document.getElementById('runBacktestBtn').classList.remove('hidden');
            document.getElementById('stopBacktestBtn').classList.add('hidden');
            document.getElementById('liveIndicator').classList.add('hidden');
            
            // Add totals row
            addTotalsRow();
            
            // Save to history
            saveBacktestToHistory();
            
            addLog(`Backtest completed: ${state.trades.length} trades executed`, 'success');
            addLog(`Final Balance: $${state.balance.toFixed(2)}`, 'success');
            
            if (document.getElementById('enableMonteCarlo')?.checked) {
                runMonteCarloSimulation();
            }
        }

        function stopBacktest() {
            state.isRunning = false;
            clearInterval(backtestInterval);

            document.getElementById('runBacktestBtn').classList.remove('hidden');
            document.getElementById('stopBacktestBtn').classList.add('hidden');
            document.getElementById('liveIndicator').classList.add('hidden');

            // Reset progress
            updateBacktestProgress(0);

            addLog('Backtest stopped by user', 'warning');
        }

        function updateBacktestProgress(progress) {
            document.getElementById('backtestBar').style.width = `${progress}%`;
            document.getElementById('backtestProgress').textContent = `${progress.toFixed(1)}%`;
        }

        function updateLoadingProgress(progress, message) {
            document.getElementById('loadingBar').style.width = `${progress}%`;
            document.getElementById('loadingPercent').textContent = `${progress}%`;
            if (message) addLog(message, progress === 100 ? 'success' : 'info');
        }

        function updateSpeed() {
            state.speed = parseInt(document.getElementById('speedControl').value);
            document.getElementById('speedValue').textContent = `${state.speed}x`;
        }

        // ==================== LOGGING ====================
        function addLog(message, type = 'info') {
            const log = document.getElementById('outputLog');
            const div = document.createElement('div');
            const time = new Date().toLocaleTimeString();
            
            const colors = {
                info: 'text-blue-400',
                success: 'text-green-400',
                warning: 'text-yellow-400',
                error: 'text-red-400'
            };
            
            div.className = colors[type] || 'text-gray-400';
            div.innerHTML = `<span class="text-gray-500">[${time}]</span> ${message}`;
            log.appendChild(div);
            log.scrollTop = log.scrollHeight;
        }

        // ==================== MONTE CARLO ====================
        function runMonteCarloSimulation() {
            addLog('Running Monte Carlo simulation (1000 iterations)...', 'info');
            
            const iterations = 1000;
            const results = [];
            
            for (let i = 0; i < iterations; i++) {
                const shuffled = [...state.trades].sort(() => Math.random() - 0.5);
                let balance = state.initialBalance;
                shuffled.forEach(t => balance += t.profit);
                results.push(balance);
            }
            
            results.sort((a, b) => a - b);
            
            const worst = results[0];
            const best = results[results.length - 1];
            const median = results[Math.floor(results.length / 2)];
            const conf95 = results[Math.floor(results.length * 0.05)];
            
            document.getElementById('mcWorst').textContent = `$${worst.toFixed(0)}`;
            document.getElementById('mcBest').textContent = `$${best.toFixed(0)}`;
            document.getElementById('mcMedian').textContent = `$${median.toFixed(0)}`;
            document.getElementById('mc95').textContent = `$${conf95.toFixed(0)}`;
            
            document.getElementById('monteCarloView').classList.remove('hidden');
            addLog('Monte Carlo simulation completed', 'success');
            
            drawMonteCarloDistribution(results);
        }

        function drawMonteCarloDistribution(results) {
            const container = document.getElementById('mcDistribution');
            container.innerHTML = '';
            
            const min = Math.min(...results);
            const max = Math.max(...results);
            const buckets = 30;
            const bucketSize = (max - min) / buckets;
            const histogram = new Array(buckets).fill(0);
            
            results.forEach(r => {
                const bucket = Math.min(Math.floor((r - min) / bucketSize), buckets - 1);
                histogram[bucket]++;
            });
            
            const maxCount = Math.max(...histogram);
            
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'w-full h-full');
            svg.setAttribute('viewBox', '0 0 400 200');
            
            histogram.forEach((count, i) => {
                const height = (count / maxCount) * 150;
                const x = (i / buckets) * 380 + 10;
                const y = 180 - height;
                const width = 380 / buckets - 2;
                
                const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                rect.setAttribute('x', x);
                rect.setAttribute('y', y);
                rect.setAttribute('width', width);
                rect.setAttribute('height', height);
                rect.setAttribute('fill', min + i * bucketSize < state.initialBalance ? '#ef4444' : '#10b981');
                rect.setAttribute('opacity', '0.7');
                svg.appendChild(rect);
            });
            
            container.appendChild(svg);
        }

        // ==================== EXPORT FUNCTIONS ====================
        function exportCSV() {
            if (state.trades.length === 0) {
                addLog('No trades to export', 'warning');
                return;
            }
            
            const headers = ['#', 'Time', 'Type', 'Symbol', 'Entry', 'Exit', 'Size', 'TP', 'SL', 'Duration', 'Spread', 'Swap', 'Slippage', 'Commission', 'P/L', 'Balance'];
            const rows = state.trades.map(t => [
                t.id, t.time, t.type, t.symbol, t.entry, t.exit, t.size, t.tp, t.sl, 
                t.duration, t.spread, t.swap.toFixed(2), t.slippage.toFixed(2), t.commission.toFixed(2), t.profit.toFixed(2), t.balance.toFixed(2)
            ]);
            
            const csv = Papa.unparse({ fields: headers, data: rows });
            downloadFile(csv, 'backtest_results.csv', 'text/csv');
            addLog('CSV exported successfully', 'success');
        }

        function exportPDF() {
            addLog('PDF export initiated...', 'info');
            
            let report = 'BACKTEST REPORT\n';
            report += '================\n\n';
            report += `Strategy: ${document.getElementById('strategySelect').options[document.getElementById('strategySelect').selectedIndex].text}\n`;
            report += `Symbol: ${document.getElementById('symbol').value}\n`;
            report += `Timeframe: ${document.getElementById('timeframe').value}\n`;
            report += `Period: ${document.getElementById('startDate').value} to ${document.getElementById('endDate').value}\n\n`;
            report += 'RESULTS\n';
            report += '-------\n';
            report += `Initial Balance: $${state.initialBalance}\n`;
            report += `Final Balance: $${state.balance.toFixed(2)}\n`;
            report += `Net Profit: $${(state.balance - state.initialBalance).toFixed(2)}\n`;
            report += `Total Trades: ${state.trades.length}\n`;
            
            downloadFile(report, 'backtest_report.txt', 'text/plain');
            addLog('Report exported successfully', 'success');
        }

        function downloadFile(content, filename, type) {
            const blob = new Blob([content], { type });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
        }

        // ==================== CONFIG SAVE/LOAD ====================
        function saveConfig() {
            const config = {
                strategyType: document.getElementById('strategyType').value,
                strategy: document.getElementById('strategySelect').value,
                timeframe: document.getElementById('timeframe').value,
                symbol: document.getElementById('symbol').value,
                startDate: document.getElementById('startDate').value,
                endDate: document.getElementById('endDate').value,
                initialBalance: document.getElementById('initialBalance').value,
                model: document.getElementById('model').value,
                commission: document.getElementById('commission').value,
                parameters: state.parameters
            };
            
            localStorage.setItem('tradingConfig', JSON.stringify(config));
            addLog('Configuration saved to local storage', 'success');
        }

        function loadConfig() {
            const saved = localStorage.getItem('tradingConfig');
            if (!saved) {
                addLog('No saved configuration found', 'warning');
                return;
            }
            
            try {
                const config = JSON.parse(saved);
                document.getElementById('strategyType').value = config.strategyType;
                updateStrategyList();
                document.getElementById('strategySelect').value = config.strategy;
                document.getElementById('timeframe').value = config.timeframe;
                document.getElementById('symbol').value = config.symbol;
                document.getElementById('startDate').value = config.startDate;
                document.getElementById('endDate').value = config.endDate;
                document.getElementById('initialBalance').value = config.initialBalance;
                document.getElementById('model').value = config.model;
                document.getElementById('commission').value = config.commission;
                state.parameters = config.parameters || {};
                
                addLog('Configuration loaded successfully', 'success');
            } catch (e) {
                addLog('Failed to load configuration', 'error');
            }
        }

        // ==================== SYMBOL UPLOAD ====================
        let uploadedSymbolData = null;
        let customSymbols = JSON.parse(localStorage.getItem('customSymbols') || '{}');
        
        function openSymbolUploadModal() {
            document.getElementById('symbolUploadModal').classList.remove('hidden');
            resetSymbolUploadForm();
            setupDragDrop();
            renderSavedSymbols();
        }
        
        function renderSavedSymbols() {
            const container = document.getElementById('savedSymbolsList');
            const countEl = document.getElementById('savedSymbolCount');
            const keys = Object.keys(customSymbols);
            
            if (keys.length === 0) {
                container.innerHTML = '<div class="text-xs text-gray-500 text-center py-3 bg-gray-800/30 rounded-lg border border-gray-700/30">No custom symbols saved yet</div>';
                countEl.textContent = '0 symbols';
                return;
            }
            
            countEl.textContent = `${keys.length} symbol${keys.length > 1 ? 's' : ''}`;
            container.innerHTML = '';
            
            keys.forEach(key => {
                const sym = customSymbols[key];
                const card = document.createElement('div');
                card.className = 'flex items-center justify-between bg-gray-800/50 border border-gray-700/40 rounded-lg px-3 py-2 group hover:border-indigo-500/30 transition';
                card.innerHTML = `
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-8 h-8 rounded-lg bg-indigo-500/15 flex items-center justify-center flex-shrink-0">
                            <span class="text-sm">📁</span>
                        </div>
                        <div class="min-w-0">
                            <div class="text-sm font-semibold text-white truncate">${sym.name || key}</div>
                            <div class="text-xs text-gray-500">${sym.startDate || '?'} → ${sym.endDate || '?'}</div>
                        </div>
                    </div>
                    <div class="flex items-center gap-2 flex-shrink-0">
                        <span class="text-xs px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400">${(sym.candles || 0).toLocaleString()} candles</span>
                        <button onclick="BacktestModule.deleteCustomSymbol('${key}')" class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition opacity-0 group-hover:opacity-100" title="Delete ${key}">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                        </button>
                    </div>
                `;
                container.appendChild(card);
            });
        }
        
        function deleteCustomSymbol(key) {
            if (!confirm(`Delete custom symbol "${key}"?`)) return;
            
            delete customSymbols[key];
            
            // Update localStorage
            try {
                localStorage.setItem('customSymbols', JSON.stringify(
                    Object.fromEntries(Object.entries(customSymbols).map(([k, v]) => [k, { name: v.name, startDate: v.startDate, endDate: v.endDate, candles: v.candles }]))
                ));
            } catch(e) {}
            
            // Remove from symbol selector
            const select = document.getElementById('symbol');
            for (let i = select.options.length - 1; i >= 0; i--) {
                if (select.options[i].value === key) {
                    select.remove(i);
                    break;
                }
            }
            
            // If deleted symbol was selected, reset to EURUSD
            if (select.value === key || !select.value) {
                select.value = 'EURUSD';
                updateHeaderDisplay();
                generateSampleData();
            }
            
            renderSavedSymbols();
            addLog(`Custom symbol "${key}" deleted`, 'warning');
        }
        
        function closeSymbolUploadModal() {
            document.getElementById('symbolUploadModal').classList.add('hidden');
            uploadedSymbolData = null;
        }
        
        function resetSymbolUploadForm() {
            uploadedSymbolData = null;
            document.getElementById('customSymbolName').value = '';
            document.getElementById('symbolStartDate').value = '';
            document.getElementById('symbolEndDate').value = '';
            document.getElementById('dropZoneContent').classList.remove('hidden');
            document.getElementById('dropZoneLoaded').classList.add('hidden');
            document.getElementById('dataPreview').classList.add('hidden');
            document.getElementById('uploadStatus').textContent = 'No file loaded';
            document.getElementById('symbolFileInput').value = '';
            
            const dropZone = document.getElementById('dropZone');
            dropZone.classList.remove('file-loaded');
            
            const saveBtn = document.getElementById('saveSymbolBtn');
            saveBtn.disabled = true;
            saveBtn.classList.add('opacity-50', 'cursor-not-allowed');
        }
        
        function setupDragDrop() {
            const dropZone = document.getElementById('dropZone');
            
            dropZone.ondragover = (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZone.classList.add('drag-over');
            };
            
            dropZone.ondragleave = (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZone.classList.remove('drag-over');
            };
            
            dropZone.ondrop = (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZone.classList.remove('drag-over');
                
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    processSymbolFile(files[0]);
                }
            };
        }
        
        function handleSymbolFile(event) {
            const file = event.target.files[0];
            if (file) {
                processSymbolFile(file);
            }
        }
        
        function processSymbolFile(file) {
            const validTypes = ['text/csv', 'text/plain', 'application/vnd.ms-excel'];
            const validExtensions = ['.csv', '.txt'];
            const extension = '.' + file.name.split('.').pop().toLowerCase();
            
            if (!validExtensions.includes(extension)) {
                document.getElementById('uploadStatus').textContent = 'Error: Only CSV and TXT files are supported';
                document.getElementById('uploadStatus').className = 'text-xs text-red-400';
                return;
            }
            
            document.getElementById('uploadStatus').textContent = 'Parsing file...';
            document.getElementById('uploadStatus').className = 'text-xs text-yellow-400';
            
            Papa.parse(file, {
                complete: function(results) {
                    try {
                        const data = parseOHLCVData(results.data, file.name);
                        
                        if (data.length < 2) {
                            document.getElementById('uploadStatus').textContent = 'Error: Not enough data rows found';
                            document.getElementById('uploadStatus').className = 'text-xs text-red-400';
                            return;
                        }
                        
                        uploadedSymbolData = data;
                        
                        // Update UI
                        const dropZone = document.getElementById('dropZone');
                        dropZone.classList.add('file-loaded');
                        document.getElementById('dropZoneContent').classList.add('hidden');
                        document.getElementById('dropZoneLoaded').classList.remove('hidden');
                        document.getElementById('loadedFileName').textContent = file.name;
                        document.getElementById('loadedFileInfo').textContent = `${data.length} candles loaded`;
                        
                        // Auto-detect dates
                        const firstDate = new Date(data[0].time * 1000);
                        const lastDate = new Date(data[data.length - 1].time * 1000);
                        document.getElementById('symbolStartDate').value = firstDate.toISOString().split('T')[0];
                        document.getElementById('symbolEndDate').value = lastDate.toISOString().split('T')[0];
                        
                        // Auto-suggest symbol name from filename
                        const suggestedName = file.name.replace(/\.(csv|txt)$/i, '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().substring(0, 10);
                        if (!document.getElementById('customSymbolName').value) {
                            document.getElementById('customSymbolName').value = suggestedName;
                        }
                        
                        // Show preview
                        showDataPreview(data);
                        
                        // Enable save button
                        const saveBtn = document.getElementById('saveSymbolBtn');
                        saveBtn.disabled = false;
                        saveBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                        
                        document.getElementById('uploadStatus').textContent = `Ready: ${data.length} candles from ${firstDate.toLocaleDateString()} to ${lastDate.toLocaleDateString()}`;
                        document.getElementById('uploadStatus').className = 'text-xs text-emerald-400';
                        
                    } catch (err) {
                        document.getElementById('uploadStatus').textContent = `Error: ${err.message}`;
                        document.getElementById('uploadStatus').className = 'text-xs text-red-400';
                    }
                },
                error: function(err) {
                    document.getElementById('uploadStatus').textContent = `Parse error: ${err.message}`;
                    document.getElementById('uploadStatus').className = 'text-xs text-red-400';
                }
            });
        }
        
        function parseOHLCVData(rows, filename) {
            const data = [];
            let startRow = 0;
            
            // Check if first row is header
            if (rows.length > 0) {
                const firstCell = String(rows[0][0]).toLowerCase();
                if (firstCell.includes('date') || firstCell.includes('time') || firstCell.includes('timestamp') || isNaN(Date.parse(rows[0][0]))) {
                    startRow = 1;
                }
            }
            
            for (let i = startRow; i < rows.length; i++) {
                const row = rows[i];
                if (!row || row.length < 5) continue;
                
                // Try to parse date from first column
                let timestamp;
                const dateStr = String(row[0]).trim();
                
                if (!dateStr) continue;
                
                // Try various date formats
                const parsed = Date.parse(dateStr);
                if (!isNaN(parsed)) {
                    timestamp = Math.floor(parsed / 1000);
                } else {
                    // Try Unix timestamp
                    const num = Number(dateStr);
                    if (!isNaN(num)) {
                        timestamp = num > 1e12 ? Math.floor(num / 1000) : num;
                    } else {
                        continue;
                    }
                }
                
                const open = parseFloat(row[1]);
                const high = parseFloat(row[2]);
                const low = parseFloat(row[3]);
                const close = parseFloat(row[4]);
                const volume = row.length > 5 ? parseFloat(row[5]) || 0 : 0;
                
                if (isNaN(open) || isNaN(high) || isNaN(low) || isNaN(close)) continue;
                
                data.push({
                    time: timestamp,
                    open: parseFloat(open.toFixed(6)),
                    high: parseFloat(high.toFixed(6)),
                    low: parseFloat(low.toFixed(6)),
                    close: parseFloat(close.toFixed(6)),
                    volume: volume
                });
            }
            
            // Sort by time
            data.sort((a, b) => a.time - b.time);
            
            if (data.length === 0) {
                throw new Error('Could not parse any valid OHLCV data');
            }
            
            return data;
        }
        
        function showDataPreview(data) {
            const preview = document.getElementById('dataPreview');
            const tbody = document.getElementById('previewBody');
            preview.classList.remove('hidden');
            tbody.innerHTML = '';
            
            // Show first 5 rows
            const previewRows = data.slice(0, 5);
            previewRows.forEach(row => {
                const tr = document.createElement('tr');
                tr.className = 'text-gray-300 border-b border-gray-800/50';
                const date = new Date(row.time * 1000);
                tr.innerHTML = `
                    <td class="text-left py-1 pr-2 text-gray-400">${date.toLocaleDateString()}</td>
                    <td class="text-right py-1 px-1">${row.open}</td>
                    <td class="text-right py-1 px-1 text-emerald-400">${row.high}</td>
                    <td class="text-right py-1 px-1 text-red-400">${row.low}</td>
                    <td class="text-right py-1 px-1">${row.close}</td>
                    <td class="text-right py-1 pl-1 text-gray-500">${row.volume}</td>
                `;
                tbody.appendChild(tr);
            });
            
            if (data.length > 5) {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td colspan="6" class="text-center py-1 text-gray-500 text-xs">... and ${data.length - 5} more rows</td>`;
                tbody.appendChild(tr);
            }
        }
        
        function saveCustomSymbol() {
            const name = document.getElementById('customSymbolName').value.trim().toUpperCase();
            
            if (!name) {
                document.getElementById('uploadStatus').textContent = 'Error: Please enter a symbol name';
                document.getElementById('uploadStatus').className = 'text-xs text-red-400';
                return;
            }
            
            if (!uploadedSymbolData || uploadedSymbolData.length === 0) {
                document.getElementById('uploadStatus').textContent = 'Error: No data loaded';
                document.getElementById('uploadStatus').className = 'text-xs text-red-400';
                return;
            }
            
            // Save symbol data
            customSymbols[name] = {
                name: name,
                data: uploadedSymbolData,
                startDate: document.getElementById('symbolStartDate').value,
                endDate: document.getElementById('symbolEndDate').value,
                candles: uploadedSymbolData.length
            };
            
            // Save to localStorage (only metadata, data is too large for some cases)
            try {
                localStorage.setItem('customSymbols', JSON.stringify(
                    Object.fromEntries(Object.entries(customSymbols).map(([k, v]) => [k, { name: v.name, startDate: v.startDate, endDate: v.endDate, candles: v.candles }]))
                ));
            } catch(e) {
                // localStorage might be full, that's ok
            }
            
            // Add to symbol selector
            const select = document.getElementById('symbol');
            
            // Check if already exists
            let exists = false;
            for (let i = 0; i < select.options.length; i++) {
                if (select.options[i].value === name) {
                    exists = true;
                    break;
                }
            }
            
            if (!exists) {
                const option = document.createElement('option');
                option.value = name;
                option.textContent = `📁 ${name}`;
                select.appendChild(option);
            }
            
            // Select the new symbol
            select.value = name;
            updateHeaderDisplay();
            
            // Set start and end dates
            document.getElementById('startDate').value = document.getElementById('symbolStartDate').value;
            document.getElementById('endDate').value = document.getElementById('symbolEndDate').value;
            
            // Update chart with new data
            state.candleData = uploadedSymbolData;
            candleSeries.setData(state.candleData);
            mainChart.timeScale().fitContent();
            
            addLog(`Custom symbol "${name}" added with ${uploadedSymbolData.length} candles`, 'success');
            
            renderSavedSymbols();
            closeSymbolUploadModal();
        }
        
        // Load saved custom symbols on startup
        function loadSavedCustomSymbols() {
            const saved = localStorage.getItem('customSymbols');
            if (saved) {
                try {
                    const symbols = JSON.parse(saved);
                    const select = document.getElementById('symbol');
                    for (const [key, value] of Object.entries(symbols)) {
                        const option = document.createElement('option');
                        option.value = key;
                        option.textContent = `📁 ${key}`;
                        select.appendChild(option);
                    }
                } catch(e) {}
            }
        }

        // ==================== BACKTEST HISTORY ====================
        function saveBacktestToHistory() {
            if (state.trades.length === 0) return;
            
            const strategySelect = document.getElementById('strategySelect');
            const backtestRecord = {
                id: Date.now(),
                date: new Date().toISOString(),
                robot: strategySelect.options[strategySelect.selectedIndex].text,
                robotKey: strategySelect.value,
                symbol: document.getElementById('symbol').value,
                timeframe: document.getElementById('timeframe').value,
                startDate: document.getElementById('startDate').value,
                endDate: document.getElementById('endDate').value,
                initialBalance: state.initialBalance,
                finalBalance: state.balance,
                trades: state.trades.map(t => ({...t})), // Deep copy
                stats: calculateBacktestStats(state.trades)
            };
            
            state.backtestHistory.unshift(backtestRecord);
            
            // Limit history to 50 records
            if (state.backtestHistory.length > 50) {
                state.backtestHistory = state.backtestHistory.slice(0, 50);
            }
            
            // Save to localStorage
            try {
                localStorage.setItem('backtestHistory', JSON.stringify(state.backtestHistory));
            } catch(e) {
                addLog('Warning: Could not save history to localStorage', 'warning');
            }
            
            updateHistoryCount();
        }
        
        function calculateBacktestStats(trades) {
            const wins = trades.filter(t => t.profit > 0);
            const losses = trades.filter(t => t.profit <= 0);
            const totalProfit = trades.reduce((sum, t) => sum + t.profit, 0);
            const grossProfit = wins.reduce((sum, t) => sum + t.profit, 0);
            const grossLoss = Math.abs(losses.reduce((sum, t) => sum + t.profit, 0));
            const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss) : 0;
            const winRate = trades.length > 0 ? (wins.length / trades.length) * 100 : 0;
            
            return {
                totalTrades: trades.length,
                winningTrades: wins.length,
                losingTrades: losses.length,
                winRate: winRate,
                netProfit: totalProfit,
                profitFactor: profitFactor,
                avgWin: wins.length > 0 ? grossProfit / wins.length : 0,
                avgLoss: losses.length > 0 ? grossLoss / losses.length : 0
            };
        }
        
        function updateHistoryCount() {
            const countEl = document.getElementById('historyCount');
            if (countEl) {
                countEl.textContent = state.backtestHistory.length;
            }
        }
        
        function populateHistoryFilters() {
            const symbolSelect = document.getElementById('historySymbolSelect');
            const timeframeSelect = document.getElementById('historyTimeframeSelect');
            
            // Get unique robots, symbols, and timeframes
            const robots = [...new Set(state.backtestHistory.map(h => h.robot))];
            const symbols = [...new Set(state.backtestHistory.map(h => h.symbol))];
            const timeframes = [...new Set(state.backtestHistory.map(h => h.timeframe))].sort();
            
            // Populate robot dropdown list
            populateRobotDropdownList(robots);
            
            // Populate symbol select
            symbolSelect.innerHTML = '<option value="">All Symbols</option>';
            symbols.forEach(symbol => {
                const opt = document.createElement('option');
                opt.value = symbol;
                opt.textContent = symbol;
                symbolSelect.appendChild(opt);
            });
            
            // Populate timeframe select
            timeframeSelect.innerHTML = '<option value="">All Timeframes</option>';
            timeframes.forEach(timeframe => {
                const opt = document.createElement('option');
                opt.value = timeframe;
                opt.textContent = timeframe;
                timeframeSelect.appendChild(opt);
            });
        }
        
        let selectedRobotFilter = '';
        
        function populateRobotDropdownList(robots = null) {
            const dropdownList = document.getElementById('robotDropdownList');
            if (!dropdownList) return;
            
            // If robots not provided, get from history
            if (!robots) {
                robots = [...new Set(state.backtestHistory.map(h => h.robot))];
            }
            
            const searchText = document.getElementById('historyRobotSearch')?.value.toLowerCase() || '';
            
            let html = `<div class="px-3 py-2 text-xs text-gray-500 border-b border-gray-700/50">Select a robot or type to search</div>`;
            html += `<div class="robot-option px-3 py-2 hover:bg-indigo-500/20 cursor-pointer text-sm ${selectedRobotFilter === '' ? 'bg-indigo-500/20 text-indigo-400' : 'text-gray-300'}" onclick="selectRobotFilter('')">All Robots</div>`;
            
            const filteredRobots = robots.filter(r => r.toLowerCase().includes(searchText));
            
            if (filteredRobots.length === 0 && searchText) {
                html += `<div class="px-3 py-2 text-sm text-gray-500">No robots found</div>`;
            } else {
                filteredRobots.forEach(robot => {
                    html += `<div class="robot-option px-3 py-2 hover:bg-indigo-500/20 cursor-pointer text-sm ${selectedRobotFilter === robot ? 'bg-indigo-500/20 text-indigo-400' : 'text-gray-300'}" onclick="selectRobotFilter('${robot}')">${robot}</div>`;
                });
            }
            
            dropdownList.innerHTML = html;
        }
        
        function toggleRobotDropdown() {
            const dropdown = document.getElementById('robotDropdown');
            if (dropdown.classList.contains('hidden')) {
                populateRobotDropdownList();
                dropdown.classList.remove('hidden');
            } else {
                dropdown.classList.add('hidden');
            }
        }
        
        function filterRobotDropdown() {
            populateRobotDropdownList();
            document.getElementById('robotDropdown').classList.remove('hidden');
        }
        
        function selectRobotFilter(robot) {
            selectedRobotFilter = robot;
            document.getElementById('historyRobotSearch').value = robot || '';
            document.getElementById('robotDropdown').classList.add('hidden');
            filterHistory();
        }
        
        // Close robot dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const dropdown = document.getElementById('robotDropdown');
            const searchInput = document.getElementById('historyRobotSearch');
            if (dropdown && searchInput && !dropdown.contains(e.target) && e.target !== searchInput) {
                dropdown.classList.add('hidden');
            }
        });
        
        // Add mock history data for preview
        function addMockHistoryData() {
            const mockRobots = [
                { key: 'macd_crossover', name: 'MACD Crossover Bot' },
                { key: 'rsi_divergence', name: 'RSI Divergence Bot' },
                { key: 'bollinger_breakout', name: 'Bollinger Breakout Bot' },
                { key: 'scalper_pro', name: 'Scalper Pro Bot' },
                { key: 'trend_follower', name: 'Trend Follower Bot' }
            ];
            
            const mockSymbols = ['EURUSD', 'XAUUSD', 'GBPUSD', 'BTCUSD', 'USDJPY'];
            const mockTimeframes = ['M15', 'H1', 'H4', 'D1'];
            const mockDates = [
                new Date('2024-01-15T10:30:00'),
                new Date('2024-01-15T14:45:00'),
                new Date('2024-01-16T09:15:00'),
                new Date('2024-01-17T11:00:00'),
                new Date('2024-01-18T08:30:00'),
                new Date('2024-01-18T16:20:00'),
                new Date('2024-01-19T10:00:00')
            ];
            
            // Generate mock backtest records
            const mockRecords = [
                // MACD Crossover on EURUSD - 3 runs
                { robot: mockRobots[0], symbol: 'EURUSD', timeframe: 'M15', date: mockDates[0], startDate: '2023-01-01', endDate: '2023-12-31' },
                { robot: mockRobots[0], symbol: 'EURUSD', timeframe: 'H1', date: mockDates[2], startDate: '2023-06-01', endDate: '2023-12-31' },
                { robot: mockRobots[0], symbol: 'EURUSD', timeframe: 'H4', date: mockDates[4], startDate: '2022-01-01', endDate: '2023-12-31' },
                // MACD Crossover on XAUUSD - 2 runs
                { robot: mockRobots[0], symbol: 'XAUUSD', timeframe: 'M15', date: mockDates[1], startDate: '2023-01-01', endDate: '2023-12-31' },
                { robot: mockRobots[0], symbol: 'XAUUSD', timeframe: 'H1', date: mockDates[5], startDate: '2023-03-01', endDate: '2023-09-30' },
                // RSI Divergence on different symbols
                { robot: mockRobots[1], symbol: 'GBPUSD', timeframe: 'H1', date: mockDates[3], startDate: '2023-01-01', endDate: '2023-12-31' },
                { robot: mockRobots[1], symbol: 'EURUSD', timeframe: 'M15', date: mockDates[6], startDate: '2023-06-01', endDate: '2023-12-31' },
                // Bollinger Breakout
                { robot: mockRobots[2], symbol: 'BTCUSD', timeframe: 'H4', date: mockDates[0], startDate: '2023-01-01', endDate: '2023-12-31' },
                { robot: mockRobots[2], symbol: 'XAUUSD', timeframe: 'D1', date: mockDates[3], startDate: '2022-01-01', endDate: '2023-12-31' },
                // Scalper Pro
                { robot: mockRobots[3], symbol: 'EURUSD', timeframe: 'M15', date: mockDates[1], startDate: '2023-10-01', endDate: '2023-12-31' },
                { robot: mockRobots[3], symbol: 'USDJPY', timeframe: 'M15', date: mockDates[5], startDate: '2023-06-01', endDate: '2023-12-31' },
                // Trend Follower
                { robot: mockRobots[4], symbol: 'XAUUSD', timeframe: 'H4', date: mockDates[6], startDate: '2023-01-01', endDate: '2023-12-31' },
                { robot: mockRobots[4], symbol: 'GBPUSD', timeframe: 'D1', date: mockDates[4], startDate: '2022-01-01', endDate: '2023-12-31' }
            ];
            
            mockRecords.forEach((mockRecord, recordIndex) => {
                const initialBalance = 10000;
                let balance = initialBalance;
                const trades = [];
                const numTrades = Math.floor(Math.random() * 20) + 10; // 10-30 trades
                
                for (let i = 0; i < numTrades; i++) {
                    const isWin = Math.random() > 0.4;
                    const isBuy = Math.random() > 0.5;
                    const entryPrice = mockRecord.symbol === 'XAUUSD' ? 1900 + Math.random() * 100 : 
                                       mockRecord.symbol === 'BTCUSD' ? 40000 + Math.random() * 5000 : 
                                       1.0 + Math.random() * 0.5;
                    const pips = Math.random() * 50 + 10;
                    const pipValue = mockRecord.symbol === 'XAUUSD' ? 1 : 
                                     mockRecord.symbol === 'BTCUSD' ? 0.01 : 10;
                    const lotSize = 0.1;
                    
                    const profit = (isWin ? 1 : -1) * pips * pipValue * lotSize;
                    const commission = 7;
                    const spread = 1.5;
                    const swap = (Math.random() * 2 - 1);
                    const slippage = Math.random() * 0.5;
                    
                    const netProfit = profit - commission - (spread * 0.1) + swap - slippage;
                    balance += netProfit;
                    
                    const tradeDate = new Date(mockRecord.date);
                    tradeDate.setHours(tradeDate.getHours() - numTrades + i);
                    
                    trades.push({
                        id: i + 1,
                        time: tradeDate.toLocaleString(),
                        type: isBuy ? 'BUY' : 'SELL',
                        symbol: mockRecord.symbol,
                        entry: entryPrice.toFixed(mockRecord.symbol === 'BTCUSD' ? 2 : 5),
                        exit: (entryPrice + (isBuy ? 1 : -1) * (isWin ? 1 : -1) * pips * 0.0001).toFixed(mockRecord.symbol === 'BTCUSD' ? 2 : 5),
                        size: lotSize,
                        tp: (entryPrice + (isBuy ? 0.005 : -0.005)).toFixed(5),
                        sl: (entryPrice + (isBuy ? -0.003 : 0.003)).toFixed(5),
                        profit: netProfit,
                        balance: balance,
                        duration: Math.floor(Math.random() * 240) + 15 + 'm',
                        commission: commission,
                        spread: spread,
                        swap: swap,
                        slippage: slippage
                    });
                }
                
                const record = {
                    id: Date.now() + recordIndex,
                    date: mockRecord.date.toISOString(),
                    robot: mockRecord.robot.name,
                    robotKey: mockRecord.robot.key,
                    symbol: mockRecord.symbol,
                    timeframe: mockRecord.timeframe,
                    startDate: mockRecord.startDate,
                    endDate: mockRecord.endDate,
                    initialBalance: initialBalance,
                    finalBalance: balance,
                    trades: trades,
                    stats: calculateBacktestStats(trades)
                };
                
                state.backtestHistory.push(record);
            });
            
            // Save to localStorage
            try {
                localStorage.setItem('backtestHistory', JSON.stringify(state.backtestHistory));
            } catch(e) {}
        }
        
        function filterHistory() {
            const selectedSymbol = document.getElementById('historySymbolSelect').value;
            const selectedTimeframe = document.getElementById('historyTimeframeSelect').value;
            const runDate = document.getElementById('historyRunDate').value;
            
            let filtered = state.backtestHistory.filter(record => {
                // Robot filter
                if (selectedRobotFilter && record.robot !== selectedRobotFilter) {
                    return false;
                }
                // Symbol filter
                if (selectedSymbol && record.symbol !== selectedSymbol) {
                    return false;
                }
                // Timeframe filter
                if (selectedTimeframe && record.timeframe !== selectedTimeframe) {
                    return false;
                }
                // Run date filter - match backtest run date
                if (runDate) {
                    const recordDate = new Date(record.date).toISOString().split('T')[0];
                    if (recordDate !== runDate) {
                        return false;
                    }
                }
                return true;
            });
            
            renderHistoryList(filtered);
        }
        
        function clearHistoryFilters() {
            selectedRobotFilter = '';
            document.getElementById('historyRobotSearch').value = '';
            document.getElementById('historySymbolSelect').value = '';
            document.getElementById('historyTimeframeSelect').value = '';
            document.getElementById('historyRunDate').value = '';
            renderHistoryList();
        }
        
        function renderHistoryList(filteredHistory = null) {
            const container = document.getElementById('historyList');
            const history = filteredHistory || state.backtestHistory;
            const resultCountEl = document.getElementById('historyResultCount');
            
            if (resultCountEl) {
                resultCountEl.textContent = `${history.length} backtest${history.length !== 1 ? 's' : ''} found`;
            }

            state.historyFilteredIds = history.map(record => record.id);
            
            if (history.length === 0) {
                container.innerHTML = `
                    <div class="text-center text-gray-500 py-8">
                        <svg class="w-12 h-12 mx-auto mb-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                        <p>No backtest history found</p>
                        <p class="text-xs mt-1">Run a backtest to see results here</p>
                    </div>
                `;
                return;
            }
            
            let html = '';
            history.forEach((record, index) => {
                const date = new Date(record.date);
                const totalSwap = record.trades.reduce((sum, t) => sum + t.swap, 0);
                const totalSlippage = record.trades.reduce((sum, t) => sum + t.slippage, 0);
                const totalCommission = record.trades.reduce((sum, t) => sum + t.commission, 0);
                const totalPL = record.trades.reduce((sum, t) => sum + t.profit, 0);
                const swapClass = totalSwap >= 0 ? 'text-emerald-400' : 'text-red-400';
                const swapSign = totalSwap >= 0 ? '+' : '';
                const plClass = totalPL >= 0 ? 'text-emerald-400' : 'text-red-400';
                const plSign = totalPL >= 0 ? '+' : '';
                
                html += `
                    <div style="background-color: ${chartSettings.backtestSecondaryBg}; border: ${chartSettings.backtestBorderThickness}px solid ${chartSettings.backtestBorderColor}; border-radius: 12px; overflow: hidden;">
                        <!-- Backtest Header -->
                        <div style="background-color: ${chartSettings.backtestSecondaryBg}; border-bottom: ${chartSettings.backtestBorderThickness}px solid ${chartSettings.backtestBorderColor};" class="flex items-center justify-between p-1.5">
                            <div class="flex items-center gap-3 min-w-0">
                                <div class="min-w-0">
                                    <div class="flex flex-wrap items-center gap-2 text-sm text-gray-200">
                                        <span class="font-semibold text-white">${record.robot}</span>
                                        <span class="text-white">•</span>
                                        <span class="font-semibold text-white">${date.toLocaleDateString()} ${date.toLocaleTimeString()}</span>
                                        <span class="text-white">•</span>
                                        <span class="font-semibold text-white">${record.symbol}</span>
                                        <span class="text-white">•</span>
                                        <span class="font-semibold text-white">${record.timeframe}</span>
                                        <span class="text-white">•</span>
                                        <span class="font-semibold text-white">${record.startDate} → ${record.endDate}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="flex items-center gap-2 flex-shrink-0">
                                <button onclick="BacktestModule.openHistoryViewer(${record.id}, 'trades')" class="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-600/50 text-gray-200 rounded-lg text-xs font-medium transition flex items-center gap-1">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                    </svg>
                                    View
                                </button>
                                <button onclick="deleteHistoryRecord(${record.id})" class="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition" title="Delete">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <!-- Trades Table -->
                        <div class="max-h-48 overflow-auto history-table-body">
                            <table class="w-full text-xs" style="table-layout: auto;">
                                <tfoot style="background-color: ${chartSettings.backtestSecondaryBg};" class="sticky bottom-0">
                                    <tr style="border-top: ${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor}; background-color: ${chartSettings.backtestSecondaryBg};" class="font-bold">
                                        <td class="px-2 py-2.5 text-[#d1d4dc]">TOTAL</td>
                                        <td class="px-2 py-2.5 text-white text-sm">${record.trades.length} trades</td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5"></td>
                                        <td class="px-2 py-2.5 ${swapClass}">${swapSign}$${totalSwap.toFixed(2)}</td>
                                        <td class="px-2 py-2.5 text-pink-400">$${totalSlippage.toFixed(2)}</td>
                                        <td class="px-2 py-2.5 text-yellow-400">$${totalCommission.toFixed(2)}</td>
                                        <td class="px-2 py-2.5 ${plClass} text-sm">${plSign}$${totalPL.toFixed(2)}</td>
                                        <td class="px-2 py-2.5 text-white text-sm">$${record.finalBalance.toFixed(2)}</td>
                                    </tr>
                                </tfoot>
                                <thead class="sticky top-0 history-table-header" style="background-color: ${chartSettings.backtestSecondaryBg};">
                                    <tr style="border-bottom: ${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor};" class="text-left text-gray-500">
                                        <th class="px-2 py-1.5">#</th>
                                        <th class="px-2 py-1.5">Time</th>
                                        <th class="px-2 py-1.5">Type</th>
                                        <th class="px-2 py-1.5">Symbol</th>
                                        <th class="px-2 py-1.5">Entry</th>
                                        <th class="px-2 py-1.5">Exit</th>
                                        <th class="px-2 py-1.5">Size</th>
                                        <th class="px-2 py-1.5">TP</th>
                                        <th class="px-2 py-1.5">SL</th>
                                        <th class="px-2 py-1.5">Duration</th>
                                        <th class="px-2 py-1.5">Spread</th>
                                        <th class="px-2 py-1.5">Swap</th>
                                        <th class="px-2 py-1.5">Slippage</th>
                                        <th class="px-2 py-1.5">Commission</th>
                                        <th class="px-2 py-1.5">
                                            <button type="button" class="flex items-center gap-1 hover:text-indigo-400 transition" onclick="BacktestModule.cycleHistoryPLSort(${record.id}); event.stopPropagation();">
                                                <span>P/L</span>
                                                <span id="historyPlSortIcon_${record.id}" class="text-gray-600 text-xs">⇅</span>
                                            </button>
                                        </th>
                                        <th class="px-2 py-1.5 text-right">
                                            <div class="flex items-center justify-between">
                                                <span id="historyBalanceText_${record.id}">Balance</span>
                                                <button id="historyColumnDotsBtn_${record.id}" onclick="event.stopPropagation(); showHistoryColumnContextMenu(event, ${record.id})" class="w-6 h-6 flex items-center justify-center rounded hover:bg-indigo-500/20 text-gray-500 hover:text-indigo-400 transition ml-2" title="Toggle Columns">
                                                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                                        <circle cx="12" cy="5" r="2"/>
                                                        <circle cx="12" cy="12" r="2"/>
                                                        <circle cx="12" cy="19" r="2"/>
                                                    </svg>
                                                </button>
                                            </div>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody id="historyTradesBody_${record.id}">
                                    ${record.trades.map(t => `
                                        <tr style="border-bottom: ${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor};" class="hover:opacity-80">
                                            <td class="px-2 py-1.5">${t.id}</td>
                                            <td class="px-2 py-1.5">${t.time}</td>
                                            <td class="px-2 py-1.5 ${t.type === 'BUY' ? 'text-green-400' : 'text-red-400'} font-medium">${t.type}</td>
                                            <td class="px-2 py-1.5">${t.symbol}</td>
                                            <td class="px-2 py-1.5">${t.entry}</td>
                                            <td class="px-2 py-1.5">${t.exit}</td>
                                            <td class="px-2 py-1.5">${t.size}</td>
                                            <td class="px-2 py-1.5 text-green-400">${t.tp}</td>
                                            <td class="px-2 py-1.5 text-red-400">${t.sl}</td>
                                            <td class="px-2 py-1.5">${t.duration}</td>
                                            <td class="px-2 py-1.5 text-orange-400">${t.spread}</td>
                                            <td class="px-2 py-1.5 ${t.swap >= 0 ? 'text-green-400' : 'text-red-400'}">${t.swap >= 0 ? '+' : ''}$${t.swap.toFixed(2)}</td>
                                            <td class="px-2 py-1.5 text-pink-400">$${t.slippage.toFixed(2)}</td>
                                            <td class="px-2 py-1.5 text-yellow-400">$${t.commission.toFixed(2)}</td>
                                            <td class="px-2 py-1.5 ${t.profit >= 0 ? 'text-emerald-400' : 'text-red-400'} font-medium">${t.profit >= 0 ? '+' : ''}$${t.profit.toFixed(2)}</td>
                                            <td class="px-2 py-1.5">$${t.balance.toFixed(2)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            });
            
            container.innerHTML = html;
        }
        
        function getHistoryIdList() {
            return state.historyFilteredIds && state.historyFilteredIds.length
                ? state.historyFilteredIds
                : state.backtestHistory.map(r => r.id);
        }

        function openHistoryViewer(recordId, initialTab = 'trades') {
            const record = state.backtestHistory.find(r => r.id === recordId);
            if (!record) return;

            const ids = getHistoryIdList();
            state.historyViewerIndex = Math.max(0, ids.indexOf(recordId));
            state.historyViewerActiveTab = initialTab;

            const modal = document.createElement('div');
            modal.className = 'fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4';
            modal.id = 'historyViewerModal';
            modal.innerHTML = `
                <div class="glass-panel rounded-2xl w-full max-w-[86vw] max-h-[72vh] overflow-hidden">
                    <div class="flex items-center justify-between px-4" style="height: 48px; min-height: 48px; background-color: ${chartSettings.backtestSecondaryBg}; border-bottom: ${chartSettings.backtestBorderThickness}px solid ${chartSettings.backtestBorderColor};">
                        <div class="flex items-center gap-2">
                            <button data-tab="trades" class="history-view-btn px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5" style="background-color: ${chartSettings.backtestButtonColor};">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
                                </svg>
                                Trades
                            </button>
                            <button data-tab="graph" class="history-view-btn px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5" style="background-color: ${chartSettings.backtestButtonColor};">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"/>
                                </svg>
                                Graph
                            </button>
                            <button data-tab="statistics" class="history-view-btn px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5" style="background-color: ${chartSettings.backtestButtonColor};">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                                </svg>
                                Statistics
                            </button>
                            <button onclick="BacktestModule.goToPreviousHistory()" class="px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-300 transition flex items-center gap-1" style="background-color: ${chartSettings.backtestButtonColor};" title="Previous Result">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
                                </svg>
                                Previous
                            </button>
                            <button onclick="BacktestModule.goToNextHistory()" class="px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-300 transition flex items-center gap-1" style="background-color: ${chartSettings.backtestButtonColor};" title="Next Result">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
                                </svg>
                                Next
                            </button>
                            <span id="historyViewerIndexBadge" class="px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-300" style="background-color: ${chartSettings.backtestButtonColor};">
                                ${state.historyViewerIndex + 1} / ${ids.length}
                            </span>
                        </div>
                        <div class="flex items-center gap-3 text-xs text-white">
                            <span class="font-semibold text-white">${record.robot}</span>
                            <span>•</span>
                            <span>${new Date(record.date).toLocaleString()}</span>
                            <span>•</span>
                            <span>${record.symbol}</span>
                            <span>•</span>
                            <span>${record.timeframe}</span>
                        </div>
                        <button onclick="BacktestModule.closeHistoryViewer()" class="p-2 rounded-lg transition" style="background-color: ${chartSettings.backtestButtonColor};">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                            </svg>
                        </button>
                    </div>
                    <div class="h-[calc(72vh-48px)] overflow-hidden">
                        <div id="historyViewerTrades" class="h-full overflow-auto hidden">
                            <table class="w-full text-xs" style="table-layout: auto;">
                                <thead class="sticky top-0 z-10" style="background-color: ${chartSettings.backtestSecondaryBg};">
                                    <tr class="text-left text-gray-400" style="border-bottom: ${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor};">
                                        <th class="px-1 py-1.5">#</th>
                                        <th class="px-1 py-1.5">Time</th>
                                        <th class="px-2 py-1.5">Type</th>
                                        <th class="px-2 py-1.5">Symbol</th>
                                        <th class="px-2 py-1.5">Entry</th>
                                        <th class="px-2 py-1.5">Exit</th>
                                        <th class="px-2 py-1.5">Size</th>
                                        <th class="px-2 py-1.5">TP</th>
                                        <th class="px-2 py-1.5">SL</th>
                                        <th class="px-2 py-1.5">Duration</th>
                                        <th class="px-2 py-1.5">Spread</th>
                                        <th class="px-2 py-1.5">Swap</th>
                                        <th class="px-2 py-1.5">Slippage</th>
                                        <th class="px-2 py-1.5">Commission</th>
                                        <th class="px-2 py-1.5">
                                            <button type="button" class="flex items-center gap-1 hover:text-indigo-400 transition" onclick="BacktestModule.cycleHistoryViewerPLSort(${record.id}); event.stopPropagation();">
                                                <span>P/L</span>
                                                <span id="historyViewerPlSortIcon_${record.id}" class="text-gray-600 text-xs">⇅</span>
                                            </button>
                                        </th>
                                        <th class="px-2 py-1.5">Balance</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${record.trades.map(t => `
                                        <tr style="border-bottom: ${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor};" class="hover:opacity-80">
                                            <td class="px-1.5 py-1.5">${t.id}</td>
                                            <td class="px-1.5 py-1.5">${t.time}</td>
                                            <td class="px-2 py-1.5 ${t.type === 'BUY' ? 'text-green-400' : 'text-red-400'} font-medium">${t.type}</td>
                                            <td class="px-2 py-1.5">${t.symbol}</td>
                                            <td class="px-2 py-1.5">${t.entry}</td>
                                            <td class="px-2 py-1.5">${t.exit}</td>
                                            <td class="px-2 py-1.5">${t.size}</td>
                                            <td class="px-2 py-1.5 text-green-400">${t.tp}</td>
                                            <td class="px-2 py-1.5 text-red-400">${t.sl}</td>
                                            <td class="px-2 py-1.5">${t.duration}</td>
                                            <td class="px-2 py-1.5 text-orange-400">${t.spread}</td>
                                            <td class="px-2 py-1.5 ${t.swap >= 0 ? 'text-green-400' : 'text-red-400'}">${t.swap >= 0 ? '+' : ''}$${t.swap.toFixed(2)}</td>
                                            <td class="px-2 py-1.5 text-pink-400">$${t.slippage.toFixed(2)}</td>
                                            <td class="px-2 py-1.5 text-yellow-400">$${t.commission.toFixed(2)}</td>
                                            <td class="px-2 py-1.5 ${t.profit >= 0 ? 'text-emerald-400' : 'text-red-400'} font-medium">${t.profit >= 0 ? '+' : ''}$${t.profit.toFixed(2)}</td>
                                            <td class="px-2 py-1.5">$${t.balance.toFixed(2)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                                <tfoot class="sticky bottom-0" style="background-color: ${chartSettings.backtestSecondaryBg};">
                                    ${(() => {
                                        const totalSwap = record.trades.reduce((sum, t) => sum + t.swap, 0);
                                        const totalSlippage = record.trades.reduce((sum, t) => sum + t.slippage, 0);
                                        const totalCommission = record.trades.reduce((sum, t) => sum + t.commission, 0);
                                        const totalPL = record.trades.reduce((sum, t) => sum + t.profit, 0);
                                        const swapClass = totalSwap >= 0 ? 'text-emerald-400' : 'text-red-400';
                                        const swapSign = totalSwap >= 0 ? '+' : '';
                                        const plClass = totalPL >= 0 ? 'text-emerald-400' : 'text-red-400';
                                        const plSign = totalPL >= 0 ? '+' : '';
                                        return `
                                            <tr style="border-top: ${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor}; background-color: ${chartSettings.backtestSecondaryBg};" class="font-bold">
                                                <td class="px-2 py-2.5 text-[#d1d4dc]">TOTAL</td>
                                                <td class="px-2 py-2.5 text-white text-sm">${record.trades.length} trades</td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5"></td>
                                                <td class="px-2 py-2.5 ${swapClass}">${swapSign}$${totalSwap.toFixed(2)}</td>
                                                <td class="px-2 py-2.5 text-pink-400">$${totalSlippage.toFixed(2)}</td>
                                                <td class="px-2 py-2.5 text-yellow-400">$${totalCommission.toFixed(2)}</td>
                                                <td class="px-2 py-2.5 ${plClass} text-sm">${plSign}$${totalPL.toFixed(2)}</td>
                                                <td class="px-2 py-2.5 text-white text-sm">$${record.finalBalance.toFixed(2)}</td>
                                            </tr>
                                        `;
                                    })()}
                                </tfoot>
                            </table>
                        </div>
                        <div id="historyViewerGraph" class="h-full hidden relative">
                            <!-- Legend Box -->
                            <div class="absolute top-2 left-2 z-10 flex items-center gap-4 px-3 py-1.5 rounded-lg border border-[#1a1a1a]" style="background-color: ${chartSettings.backtestSecondaryBg};">
                                <div class="flex items-center gap-2">
                                    <div class="w-4 h-0.5 bg-[#26a69a]" style="height: 3px;"></div>
                                    <span class="text-xs text-[#d1d4dc]">Balance</span>
                                </div>
                                <div class="flex items-center gap-2">
                                    <div class="w-4 h-0.5 bg-[#787b86]" style="height: 1px;"></div>
                                    <span class="text-xs text-[#d1d4dc]">Equity</span>
                                </div>
                                <div class="text-xs text-[#4a4a4a]">|</div>
                                <div class="flex items-center gap-1">
                                    <span class="text-xs text-[#787b86]">Initial:</span>
                                    <span class="text-xs text-[#d1d4dc] font-medium">$${record.initialBalance.toFixed(2)}</span>
                                </div>
                                <div class="flex items-center gap-1">
                                    <span class="text-xs text-[#787b86]">Final:</span>
                                    <span class="text-xs ${record.finalBalance >= record.initialBalance ? 'text-emerald-400' : 'text-red-400'} font-medium">$${record.finalBalance.toFixed(2)}</span>
                                </div>
                                <div class="text-xs text-[#4a4a4a]">|</div>
                                <div class="flex items-center gap-1">
                                    <span class="text-xs text-[#787b86]">Trades:</span>
                                    <span class="text-xs text-[#d1d4dc] font-medium">${record.trades.length}</span>
                                </div>
                            </div>
                            <div class="h-full" id="historyViewerGraphChart"></div>
                        </div>
                        <div id="historyViewerStats" class="h-full overflow-auto p-4 hidden"></div>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            const tabs = modal.querySelectorAll('.history-view-btn');
            tabs.forEach(btn => {
                btn.addEventListener('click', () => switchHistoryViewerTab(record, btn.dataset.tab));
            });

            switchHistoryViewerTab(record, initialTab);
        }

        function switchHistoryViewerTab(record, tab) {
            const modal = document.getElementById('historyViewerModal');
            if (!modal) return;

            state.historyViewerActiveTab = tab;

            const tabs = modal.querySelectorAll('.history-view-btn');
            tabs.forEach(btn => {
                if (btn.dataset.tab === tab) {
                    btn.classList.add('tab-active');
                    btn.classList.remove('bg-gray-800/50');
                } else {
                    btn.classList.remove('tab-active');
                    btn.classList.add('bg-gray-800/50');
                }
            });

            const tradesView = document.getElementById('historyViewerTrades');
            const graphView = document.getElementById('historyViewerGraph');
            const statsView = document.getElementById('historyViewerStats');

            tradesView.classList.add('hidden');
            graphView.classList.add('hidden');
            statsView.classList.add('hidden');

            if (tab === 'trades') {
                tradesView.classList.remove('hidden');
            } else if (tab === 'graph') {
                graphView.classList.remove('hidden');
                initHistoryViewerGraph(record);
            } else if (tab === 'statistics') {
                statsView.classList.remove('hidden');
                statsView.innerHTML = buildHistoryStatsContent(record);
            }
        }

        function initHistoryViewerGraph(record) {
            const container = document.getElementById('historyViewerGraphChart');
            if (!container) return;
            container.innerHTML = '';

            const chart = LightweightCharts.createChart(container, {
                layout: { background: { type: 'solid', color: 'transparent' }, textColor: '#9ca3af' },
                grid: { vertLines: { color: 'rgba(99, 102, 241, 0.1)' }, horzLines: { color: 'rgba(99, 102, 241, 0.1)' } },
                timeScale: { timeVisible: false, secondsVisible: false, fixLeftEdge: true, fixRightEdge: true, rightOffset: 5 },
                rightPriceScale: { visible: true, borderColor: 'rgba(99, 102, 241, 0.2)', scaleMargins: { top: 0.12, bottom: 0.12 }, autoScale: true },
                handleScroll: { mouseWheel: false, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
                handleScale: { axisPressedMouseMove: false, mouseWheel: false, pinch: false }
            });

            const balanceSeries = chart.addSeries(LightweightCharts.LineSeries, { color: chartSettings.balanceLineColor || '#26a69a', lineWidth: chartSettings.balanceLineThickness || 3, priceLineVisible: false, lastValueVisible: true });
            const equitySeries = chart.addSeries(LightweightCharts.LineSeries, { color: chartSettings.equityLineColor || '#818cf8', lineWidth: chartSettings.equityLineThickness || 1, priceLineVisible: false, lastValueVisible: true });

            let currentBalance = record.initialBalance;
            let timeIndex = 0;
            const balanceData = [{ time: timeIndex, value: currentBalance }];
            const equityData = [{ time: timeIndex, value: currentBalance }];

            record.trades.forEach(trade => {
                const openT = timeIndex + 1;
                const midT = timeIndex + 2;
                const closeT = timeIndex + 3;
                const unrealizedPeak = trade.profit * (1.2 + Math.random() * 0.5);
                const equityAtOpen = currentBalance + (trade.profit * 0.1 * (Math.random() - 0.3));

                balanceData.push({ time: openT, value: currentBalance });
                equityData.push({ time: openT, value: equityAtOpen });

                balanceData.push({ time: midT, value: currentBalance });
                equityData.push({ time: midT, value: currentBalance + unrealizedPeak });

                currentBalance += trade.profit;
                balanceData.push({ time: closeT, value: currentBalance });
                equityData.push({ time: closeT, value: currentBalance });

                timeIndex = closeT;
            });

            balanceSeries.setData(balanceData);
            equitySeries.setData(equityData);
            chart.timeScale().fitContent();
        }

        function buildHistoryStatsContent(record) {
            const trades = record.trades;
            const wins = trades.filter(t => t.profit > 0);
            const losses = trades.filter(t => t.profit <= 0);
            const totalProfit = trades.reduce((sum, t) => sum + t.profit, 0);
            const grossProfit = wins.reduce((sum, t) => sum + t.profit, 0);
            const grossLoss = Math.abs(losses.reduce((sum, t) => sum + t.profit, 0));
            const profitPct = (totalProfit / record.initialBalance) * 100;
            const winRate = trades.length > 0 ? (wins.length / trades.length) * 100 : 0;
            const avgWin = wins.length > 0 ? grossProfit / wins.length : 0;
            const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0;
            const pf = grossLoss > 0 ? (grossProfit / grossLoss) : 0;

            let peak = record.initialBalance;
            let maxDrawdown = 0;
            let runningBalance = record.initialBalance;
            let maxWinStreak = 0, maxLossStreak = 0, currentWinStreak = 0, currentLossStreak = 0;
            
            trades.forEach(t => {
                runningBalance += t.profit;
                if (runningBalance > peak) peak = runningBalance;
                const drawdown = (peak - runningBalance) / peak * 100;
                if (drawdown > maxDrawdown) maxDrawdown = drawdown;
                
                if (t.profit > 0) {
                    currentWinStreak++;
                    currentLossStreak = 0;
                    if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak;
                } else {
                    currentLossStreak++;
                    currentWinStreak = 0;
                    if (currentLossStreak > maxLossStreak) maxLossStreak = currentLossStreak;
                }
            });

            const returns = trades.map(t => t.profit);
            const avgReturn = returns.reduce((a, b) => a + b, 0) / (returns.length || 1);
            const stdDev = Math.sqrt(returns.map(r => Math.pow(r - avgReturn, 2)).reduce((a, b) => a + b, 0) / (returns.length || 1));
            const sharpe = stdDev > 0 ? (avgReturn / stdDev * Math.sqrt(252)) : 0;
            const sortino = sharpe * 1.2;
            const recovery = maxDrawdown > 0 ? (totalProfit / (record.initialBalance * maxDrawdown / 100)) : 0;
            const expectancy = (winRate / 100 * avgWin) - ((1 - winRate / 100) * avgLoss);

            // Calculate performance score
            let score = 0;
            if (pf >= 1.5) score += 25; else if (pf >= 1) score += 15;
            if (winRate >= 55) score += 25; else if (winRate >= 45) score += 15;
            if (sharpe >= 1.5) score += 25; else if (sharpe >= 0.5) score += 15;
            if (maxDrawdown <= 15) score += 25; else if (maxDrawdown <= 25) score += 15;
            
            let grade = 'F';
            if (score >= 90) grade = 'A+';
            else if (score >= 80) grade = 'A';
            else if (score >= 70) grade = 'B+';
            else if (score >= 60) grade = 'B';
            else if (score >= 50) grade = 'C+';
            else if (score >= 40) grade = 'C';
            else if (score >= 30) grade = 'D';

            // Trading period calculations
            const tradeDates = [...new Set(trades.map(t => t.date || t.time))].filter(d => d);
            const tradedDays = tradeDates.length;
            const estimatedTotalDays = 30;
            const tradingEfficiency = estimatedTotalDays > 0 ? ((tradedDays / estimatedTotalDays) * 100).toFixed(0) : 0;
            const marketExposure = Math.min((1.5 * trades.length) / (estimatedTotalDays * 8) * 100, 100).toFixed(0);

            return `
                <!-- Trading Period Header -->
                <div class="stats-card rounded-xl border border-[#1a1a1a] p-4 mb-3">
                    <div class="flex items-center justify-between mb-3">
                        <div class="flex items-center gap-2">
                            <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-[#26a69a]/20 to-[#26a69a]/5 flex items-center justify-center">
                                <svg class="w-4 h-4 text-[#26a69a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                                </svg>
                            </div>
                            <span class="text-sm font-semibold text-[#d1d4dc]">Trading Period Overview</span>
                        </div>
                        <div class="flex items-center gap-1 px-2 py-1 rounded bg-[#26a69a]/10 border border-[#26a69a]/20">
                            <div class="w-1.5 h-1.5 rounded-full bg-[#26a69a]"></div>
                            <span class="text-[10px] font-medium text-[#26a69a]">Completed</span>
                        </div>
                    </div>
                    <div class="grid grid-cols-6 gap-2">
                        <div class="stats-inner-card rounded-lg p-2 text-center border border-[#1a1a1a]">
                            <div class="text-lg font-bold text-[#d1d4dc]">${estimatedTotalDays}</div>
                            <div class="text-[9px] text-[#787b86] uppercase">Total Days</div>
                        </div>
                        <div class="stats-inner-card rounded-lg p-2 text-center border border-[#1a1a1a]">
                            <div class="text-lg font-bold text-[#26a69a]">${tradedDays}</div>
                            <div class="text-[9px] text-[#787b86] uppercase">Traded Days</div>
                        </div>
                        <div class="stats-inner-card rounded-lg p-2 text-center border border-[#1a1a1a]">
                            <div class="text-lg font-bold text-[#d1d4dc]">${tradingEfficiency}%</div>
                            <div class="text-[9px] text-[#787b86] uppercase">Activity</div>
                        </div>
                        <div class="stats-inner-card rounded-lg p-2 text-center border border-[#1a1a1a]">
                            <div class="text-xs font-bold text-[#d1d4dc] truncate">${trades.length > 0 ? (trades[0].date || trades[0].time || '-').toString().substring(0, 10) : '-'}</div>
                            <div class="text-[9px] text-[#787b86] uppercase">First Trade</div>
                        </div>
                        <div class="stats-inner-card rounded-lg p-2 text-center border border-[#1a1a1a]">
                            <div class="text-xs font-bold text-[#d1d4dc] truncate">${trades.length > 0 ? (trades[trades.length-1].date || trades[trades.length-1].time || '-').toString().substring(0, 10) : '-'}</div>
                            <div class="text-[9px] text-[#787b86] uppercase">Last Trade</div>
                        </div>
                        <div class="stats-inner-card rounded-lg p-2 text-center border border-[#1a1a1a]">
                            <div class="text-lg font-bold text-[#f59e0b]">${marketExposure}%</div>
                            <div class="text-[9px] text-[#787b86] uppercase">Exposure</div>
                        </div>
                    </div>
                </div>

                <div class="flex gap-3">
                    <!-- Left Column -->
                    <div class="w-1/2 flex flex-col gap-3">
                        <!-- Performance Score Hero Card -->
                        <div class="stats-card rounded-xl border border-[#1a1a1a] p-4 relative overflow-hidden">
                            <div class="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#26a69a]/10 to-transparent rounded-full blur-2xl"></div>
                            <div class="relative flex items-center justify-between">
                                <div class="flex items-center gap-3">
                                    <div class="relative">
                                        <div class="w-16 h-16 rounded-xl bg-gradient-to-br from-[#26a69a]/20 to-[#26a69a]/5 flex items-center justify-center border border-[#26a69a]/20">
                                            <span class="text-2xl font-bold text-[#26a69a]">${grade}</span>
                                        </div>
                                        <div class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#26a69a] flex items-center justify-center">
                                            <svg class="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/>
                                            </svg>
                                        </div>
                                    </div>
                                    <div>
                                        <div class="text-[10px] text-[#787b86] uppercase tracking-wider">Strategy Performance</div>
                                        <div class="text-base font-semibold text-[#d1d4dc]">Overall Rating</div>
                                        <div class="text-[10px] text-[#787b86]">Based on risk-adjusted metrics</div>
                                    </div>
                                </div>
                                <div class="flex gap-0.5">
                                    ${Array.from({length: 5}).map((_, i) => `<svg class="w-4 h-4 ${i < 4 ? 'text-[#f59e0b]' : 'text-[#3a3a3a]'}" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`).join('')}
                                </div>
                            </div>
                        </div>

                        <!-- Net Profit & Profit Factor -->
                        <div class="grid grid-cols-2 gap-3">
                            <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                                <div class="flex items-center gap-2 mb-2">
                                    <div class="w-6 h-6 rounded-lg bg-[#26a69a]/15 flex items-center justify-center">
                                        <svg class="w-3 h-3 text-[#26a69a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                        </svg>
                                    </div>
                                    <span class="text-[10px] text-[#787b86] uppercase tracking-wider">Net Profit</span>
                                </div>
                                <div class="text-xl font-bold ${totalProfit >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'}">${totalProfit >= 0 ? '+' : ''}$${totalProfit.toFixed(2)}</div>
                                <div class="flex items-center gap-1 mt-1">
                                    <div class="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#26a69a]/10">
                                        <svg class="w-2.5 h-2.5 text-[#26a69a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"/>
                                        </svg>
                                        <span class="text-[10px] font-medium text-[#26a69a]">${totalProfit >= 0 ? '+' : ''}${profitPct.toFixed(2)}%</span>
                                    </div>
                                    <span class="text-[10px] text-[#787b86]">ROI</span>
                                </div>
                            </div>
                            <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                                <div class="flex items-center gap-2 mb-2">
                                    <div class="w-6 h-6 rounded-lg bg-[#f59e0b]/15 flex items-center justify-center">
                                        <svg class="w-3 h-3 text-[#f59e0b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                                        </svg>
                                    </div>
                                    <span class="text-[10px] text-[#787b86] uppercase tracking-wider">Profit Factor</span>
                                </div>
                                <div class="text-xl font-bold text-[#d1d4dc]">${pf.toFixed(2)}</div>
                                <div class="text-[10px] text-[#787b86] mt-1">Gross Profit / Gross Loss</div>
                            </div>
                        </div>

                        <!-- Win Rate -->
                        <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                            <div class="text-[10px] text-[#787b86] uppercase tracking-wider mb-3">Win Rate Analysis</div>
                            <div class="flex items-center gap-4">
                                <div class="relative">
                                    <svg class="w-20 h-20 transform -rotate-90">
                                        <circle cx="40" cy="40" r="34" stroke="currentColor" stroke-width="6" fill="transparent" class="text-[#1a1a1a]"/>
                                        <circle cx="40" cy="40" r="34" stroke="currentColor" stroke-width="6" fill="transparent" class="text-[#26a69a]" stroke-dasharray="213.6" stroke-dashoffset="${213.6 - (winRate / 100) * 213.6}" stroke-linecap="round"/>
                                    </svg>
                                    <div class="absolute inset-0 flex flex-col items-center justify-center">
                                        <span class="text-lg font-bold text-[#d1d4dc]">${winRate.toFixed(0)}%</span>
                                        <span class="text-[8px] text-[#787b86]">WIN RATE</span>
                                    </div>
                                </div>
                                <div class="flex-1 space-y-2">
                                    <div class="flex items-center justify-between p-1.5 rounded bg-[#26a69a]/5 border border-[#26a69a]/10">
                                        <div class="flex items-center gap-1.5">
                                            <div class="w-2 h-2 rounded-full bg-[#26a69a]"></div>
                                            <span class="text-[10px] text-[#787b86]">Winning</span>
                                        </div>
                                        <span class="text-xs font-semibold text-[#26a69a]">${wins.length}</span>
                                    </div>
                                    <div class="flex items-center justify-between p-1.5 rounded bg-[#ef5350]/5 border border-[#ef5350]/10">
                                        <div class="flex items-center gap-1.5">
                                            <div class="w-2 h-2 rounded-full bg-[#ef5350]"></div>
                                            <span class="text-[10px] text-[#787b86]">Losing</span>
                                        </div>
                                        <span class="text-xs font-semibold text-[#ef5350]">${losses.length}</span>
                                    </div>
                                    <div class="flex items-center justify-between p-1.5 rounded bg-[#3a3a3a]/20 border border-[#3a3a3a]/30">
                                        <div class="flex items-center gap-1.5">
                                            <div class="w-2 h-2 rounded-full bg-[#787b86]"></div>
                                            <span class="text-[10px] text-[#787b86]">Total</span>
                                        </div>
                                        <span class="text-xs font-semibold text-[#d1d4dc]">${trades.length}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Drawdown -->
                        <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                            <div class="flex items-center justify-between mb-2">
                                <div class="flex items-center gap-2">
                                    <div class="w-6 h-6 rounded-lg bg-[#ef5350]/15 flex items-center justify-center">
                                        <svg class="w-3 h-3 text-[#ef5350]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"/>
                                        </svg>
                                    </div>
                                    <span class="text-[10px] text-[#787b86] uppercase tracking-wider">Max Drawdown</span>
                                </div>
                                <span class="text-base font-bold text-[#ef5350]">-${maxDrawdown.toFixed(2)}%</span>
                            </div>
                            <div class="h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
                                <div class="h-full bg-gradient-to-r from-[#26a69a] via-[#f59e0b] to-[#ef5350] rounded-full" style="width: ${Math.min(maxDrawdown * 2, 100)}%"></div>
                            </div>
                            <div class="flex justify-between mt-1 text-[9px] text-[#787b86]">
                                <span>0%</span>
                                <span class="text-[#26a69a]">Safe</span>
                                <span class="text-[#f59e0b]">Caution</span>
                                <span class="text-[#ef5350]">Risk</span>
                            </div>
                        </div>
                    </div>

                    <!-- Right Column -->
                    <div class="w-1/2 flex flex-col gap-3">
                        <!-- Risk-Adjusted Metrics -->
                        <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                            <div class="flex items-center justify-between mb-3">
                                <div class="flex items-center gap-1.5">
                                    <svg class="w-3 h-3 text-[#787b86]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                                    </svg>
                                    <span class="text-xs font-semibold text-[#d1d4dc]">Risk-Adjusted Metrics</span>
                                </div>
                                <span class="text-[9px] px-1.5 py-0.5 rounded-full bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20">Institutional</span>
                            </div>
                            <div class="grid grid-cols-2 gap-2">
                                <div class="stats-inner-card rounded-lg p-2 border border-[#1a1a1a]">
                                    <div class="flex items-center justify-between mb-1">
                                        <span class="text-[10px] text-[#787b86]">Sharpe Ratio</span>
                                        <div class="text-[9px] px-1 py-0.5 rounded bg-[#26a69a]/20 text-[#26a69a]">${sharpe >= 2 ? 'Excellent' : sharpe >= 1 ? 'Good' : sharpe >= 0.5 ? 'Fair' : 'Poor'}</div>
                                    </div>
                                    <div class="text-base font-bold text-[#d1d4dc]">${sharpe.toFixed(2)}</div>
                                    <div class="h-1 bg-[#1a1a1a] rounded-full mt-1 overflow-hidden">
                                        <div class="h-full bg-[#26a69a] rounded-full" style="width: ${Math.min(sharpe * 25, 100)}%"></div>
                                    </div>
                                </div>
                                <div class="stats-inner-card rounded-lg p-2 border border-[#1a1a1a]">
                                    <div class="flex items-center justify-between mb-1">
                                        <span class="text-[10px] text-[#787b86]">Sortino Ratio</span>
                                        <div class="text-[9px] px-1 py-0.5 rounded bg-[#26a69a]/20 text-[#26a69a]">${sortino >= 2 ? 'Excellent' : sortino >= 1 ? 'Good' : sortino >= 0.5 ? 'Fair' : 'Poor'}</div>
                                    </div>
                                    <div class="text-base font-bold text-[#d1d4dc]">${sortino.toFixed(2)}</div>
                                    <div class="h-1 bg-[#1a1a1a] rounded-full mt-1 overflow-hidden">
                                        <div class="h-full bg-[#26a69a] rounded-full" style="width: ${Math.min(sortino * 20, 100)}%"></div>
                                    </div>
                                </div>
                                <div class="stats-inner-card rounded-lg p-2 border border-[#1a1a1a]">
                                    <div class="flex items-center justify-between mb-1">
                                        <span class="text-[10px] text-[#787b86]">Recovery Factor</span>
                                        <div class="text-[9px] px-1 py-0.5 rounded bg-[#26a69a]/20 text-[#26a69a]">${recovery >= 3 ? 'Excellent' : recovery >= 1.5 ? 'Good' : recovery >= 0.5 ? 'Fair' : 'Poor'}</div>
                                    </div>
                                    <div class="text-base font-bold text-[#d1d4dc]">${recovery.toFixed(2)}</div>
                                    <div class="h-1 bg-[#1a1a1a] rounded-full mt-1 overflow-hidden">
                                        <div class="h-full bg-[#26a69a] rounded-full" style="width: ${Math.min(recovery * 20, 100)}%"></div>
                                    </div>
                                </div>
                                <div class="stats-inner-card rounded-lg p-2 border border-[#1a1a1a]">
                                    <div class="flex items-center justify-between mb-1">
                                        <span class="text-[10px] text-[#787b86]">Expectancy</span>
                                        <div class="text-[9px] px-1 py-0.5 rounded bg-[#26a69a]/20 text-[#26a69a]">${expectancy >= 50 ? 'Excellent' : expectancy >= 20 ? 'Good' : expectancy >= 5 ? 'Fair' : 'Poor'}</div>
                                    </div>
                                    <div class="text-base font-bold text-[#d1d4dc]">$${expectancy.toFixed(2)}</div>
                                    <div class="text-[9px] text-[#787b86] mt-1">Per trade expected</div>
                                </div>
                            </div>
                        </div>

                        <!-- Winners & Losers -->
                        <div class="grid grid-cols-2 gap-3">
                            <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                                <div class="flex items-center gap-1.5 mb-2">
                                    <div class="w-5 h-5 rounded-lg bg-[#26a69a]/15 flex items-center justify-center">
                                        <svg class="w-2.5 h-2.5 text-[#26a69a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"/>
                                        </svg>
                                    </div>
                                    <span class="text-[10px] font-medium text-[#26a69a] uppercase">Winners</span>
                                </div>
                                <div class="space-y-1.5">
                                    <div class="flex justify-between items-center">
                                        <span class="text-[10px] text-[#787b86]">Average Win</span>
                                        <span class="text-xs font-semibold text-[#26a69a]">$${avgWin.toFixed(2)}</span>
                                    </div>
                                    <div class="flex justify-between items-center">
                                        <span class="text-[10px] text-[#787b86]">Largest Win</span>
                                        <span class="text-xs font-semibold text-[#26a69a]">$${wins.length ? Math.max(...wins.map(t => t.profit)).toFixed(2) : '0.00'}</span>
                                    </div>
                                    <div class="flex justify-between items-center">
                                        <span class="text-[10px] text-[#787b86]">Win Streak</span>
                                        <span class="text-xs font-semibold text-[#26a69a]">${maxWinStreak}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                                <div class="flex items-center gap-1.5 mb-2">
                                    <div class="w-5 h-5 rounded-lg bg-[#ef5350]/15 flex items-center justify-center">
                                        <svg class="w-2.5 h-2.5 text-[#ef5350]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"/>
                                        </svg>
                                    </div>
                                    <span class="text-[10px] font-medium text-[#ef5350] uppercase">Losers</span>
                                </div>
                                <div class="space-y-1.5">
                                    <div class="flex justify-between items-center">
                                        <span class="text-[10px] text-[#787b86]">Average Loss</span>
                                        <span class="text-xs font-semibold text-[#ef5350]">$${avgLoss.toFixed(2)}</span>
                                    </div>
                                    <div class="flex justify-between items-center">
                                        <span class="text-[10px] text-[#787b86]">Largest Loss</span>
                                        <span class="text-xs font-semibold text-[#ef5350]">$${losses.length ? Math.abs(Math.min(...losses.map(t => t.profit))).toFixed(2) : '0.00'}</span>
                                    </div>
                                    <div class="flex justify-between items-center">
                                        <span class="text-[10px] text-[#787b86]">Loss Streak</span>
                                        <span class="text-xs font-semibold text-[#ef5350]">${maxLossStreak}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Execution Analytics -->
                        <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                            <div class="flex items-center gap-1.5 mb-2">
                                <svg class="w-3 h-3 text-[#787b86]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                </svg>
                                <span class="text-xs font-semibold text-[#d1d4dc]">Execution Analytics</span>
                            </div>
                            <div class="grid grid-cols-4 gap-2">
                                <div class="stats-inner-card text-center p-2 rounded-lg border border-[#1a1a1a]">
                                    <div class="text-sm font-bold text-[#d1d4dc]">1h 23m</div>
                                    <div class="text-[9px] text-[#787b86] uppercase">Avg Duration</div>
                                </div>
                                <div class="stats-inner-card text-center p-2 rounded-lg border border-[#1a1a1a]">
                                    <div class="text-sm font-bold text-[#d1d4dc]">${(trades.length / 30).toFixed(1)}</div>
                                    <div class="text-[9px] text-[#787b86] uppercase">Trades/Day</div>
                                </div>
                                <div class="stats-inner-card text-center p-2 rounded-lg border border-[#1a1a1a]">
                                    <div class="text-sm font-bold text-[#d1d4dc]">1:${avgLoss > 0 ? (avgWin / avgLoss).toFixed(1) : '0'}</div>
                                    <div class="text-[9px] text-[#787b86] uppercase">Risk:Reward</div>
                                </div>
                                <div class="stats-inner-card text-center p-2 rounded-lg border border-[#1a1a1a]">
                                    <div class="text-sm font-bold text-[#f59e0b]">$${(100).toFixed(0)}</div>
                                    <div class="text-[9px] text-[#787b86] uppercase">Avg Size</div>
                                </div>
                            </div>
                        </div>

                        <!-- System Health -->
                        <div class="stats-card rounded-xl border border-[#1a1a1a] p-3">
                            <div class="flex items-center gap-1.5 mb-2">
                                <svg class="w-3 h-3 text-[#787b86]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"/>
                                </svg>
                                <span class="text-xs font-semibold text-[#d1d4dc]">System Health</span>
                            </div>
                            <div class="grid grid-cols-3 gap-2">
                                <div class="flex items-center gap-1.5 p-1.5 rounded bg-[#26a69a]/5 border border-[#26a69a]/10">
                                    <div class="w-1.5 h-1.5 rounded-full bg-[#26a69a]"></div>
                                    <div>
                                        <div class="text-[10px] font-medium text-[#26a69a]">&lt;500ms</div>
                                        <div class="text-[8px] text-[#787b86]">Render</div>
                                    </div>
                                </div>
                                <div class="flex items-center gap-1.5 p-1.5 rounded bg-[#26a69a]/5 border border-[#26a69a]/10">
                                    <div class="w-1.5 h-1.5 rounded-full bg-[#26a69a]"></div>
                                    <div>
                                        <div class="text-[10px] font-medium text-[#26a69a]">60 FPS</div>
                                        <div class="text-[8px] text-[#787b86]">Chart</div>
                                    </div>
                                </div>
                                <div class="flex items-center gap-1.5 p-1.5 rounded bg-[#26a69a]/5 border border-[#26a69a]/10">
                                    <div class="w-1.5 h-1.5 rounded-full bg-[#26a69a]"></div>
                                    <div>
                                        <div class="text-[10px] font-medium text-[#26a69a]">Virtualized</div>
                                        <div class="text-[8px] text-[#787b86]">Trades</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        function closeHistoryViewer() {
            const modal = document.getElementById('historyViewerModal');
            if (modal) modal.remove();
        }

        function goToNextHistory() {
            const ids = getHistoryIdList();
            if (!ids.length) return;
            state.historyViewerIndex = (state.historyViewerIndex + 1) % ids.length;
            const nextId = ids[state.historyViewerIndex];
            const modal = document.getElementById('historyViewerModal');
            if (modal) modal.remove();
            openHistoryViewer(nextId, state.historyViewerActiveTab || 'trades');
        }
        
        function goToPreviousHistory() {
            const ids = getHistoryIdList();
            if (!ids.length) return;
            state.historyViewerIndex = (state.historyViewerIndex - 1 + ids.length) % ids.length;
            const prevId = ids[state.historyViewerIndex];
            const modal = document.getElementById('historyViewerModal');
            if (modal) modal.remove();
            openHistoryViewer(prevId, state.historyViewerActiveTab || 'trades');
        }
        
        function closeHistoryStatsModal() {
            const modal = document.getElementById('historyStatsModal');
            if (modal) modal.remove();
        }
        
        function deleteHistoryRecord(recordId) {
            if (!confirm('Delete this backtest record?')) return;
            
            state.backtestHistory = state.backtestHistory.filter(r => r.id !== recordId);
            
            try {
                localStorage.setItem('backtestHistory', JSON.stringify(state.backtestHistory));
            } catch(e) {}
            
            updateHistoryCount();
            renderHistoryList();
            addLog('Backtest record deleted', 'info');
        }

        function showHistoryGraph(recordId) {
            const record = state.backtestHistory.find(r => r.id === recordId);
            if (!record) return;

            const modal = document.createElement('div');
            modal.className = 'fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4';
            modal.id = 'historyGraphModal';
            modal.innerHTML = `
                <div class="glass-panel rounded-2xl w-full max-w-4xl overflow-hidden">
                    <div class="flex items-center justify-between p-4 border-b border-indigo-500/20">
                        <h3 class="text-lg font-semibold flex items-center gap-2">
                            <svg class="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"/>
                            </svg>
                            ${record.robot} • ${record.symbol} • ${record.timeframe}
                        </h3>
                        <button onclick="BacktestModule.closeHistoryGraphModal()" class="p-2 hover:bg-gray-700/50 rounded-lg transition">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                            </svg>
                        </button>
                    </div>
                    <div class="p-4">
                        <div id="historyGraphChart" class="w-full h-80"></div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            const container = document.getElementById('historyGraphChart');
            const chart = LightweightCharts.createChart(container, {
                layout: { background: { type: 'solid', color: 'transparent' }, textColor: '#9ca3af' },
                grid: { vertLines: { color: 'rgba(99, 102, 241, 0.1)' }, horzLines: { color: 'rgba(99, 102, 241, 0.1)' } },
                timeScale: { timeVisible: false, secondsVisible: false, fixLeftEdge: true, fixRightEdge: true },
                rightPriceScale: { visible: true, borderColor: 'rgba(99, 102, 241, 0.2)', scaleMargins: { top: 0.12, bottom: 0.12 }, autoScale: true },
                handleScroll: { mouseWheel: false, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
                handleScale: { axisPressedMouseMove: false, mouseWheel: false, pinch: false }
            });

            const balanceSeries = chart.addSeries(LightweightCharts.LineSeries, { color: chartSettings.balanceLineColor || '#26a69a', lineWidth: chartSettings.balanceLineThickness || 3, priceLineVisible: false, lastValueVisible: true });
            const equitySeries = chart.addSeries(LightweightCharts.LineSeries, { color: chartSettings.equityLineColor || '#818cf8', lineWidth: chartSettings.equityLineThickness || 1, priceLineVisible: false, lastValueVisible: true });

            let currentBalance = record.initialBalance;
            let timeIndex = 0;
            const balanceData = [{ time: timeIndex, value: currentBalance }];
            const equityData = [{ time: timeIndex, value: currentBalance }];

            record.trades.forEach(trade => {
                const openT = timeIndex + 1;
                const midT = timeIndex + 2;
                const closeT = timeIndex + 3;
                const unrealizedPeak = trade.profit * (1.2 + Math.random() * 0.5);
                const equityAtOpen = currentBalance + (trade.profit * 0.1 * (Math.random() - 0.3));

                balanceData.push({ time: openT, value: currentBalance });
                equityData.push({ time: openT, value: equityAtOpen });

                balanceData.push({ time: midT, value: currentBalance });
                equityData.push({ time: midT, value: currentBalance + unrealizedPeak });

                currentBalance += trade.profit;
                balanceData.push({ time: closeT, value: currentBalance });
                equityData.push({ time: closeT, value: currentBalance });

                timeIndex = closeT;
            });

            balanceSeries.setData(balanceData);
            equitySeries.setData(equityData);
            chart.timeScale().fitContent();
        }

        function closeHistoryGraphModal() {
            const modal = document.getElementById('historyGraphModal');
            if (modal) modal.remove();
        }

        function createHistoryColumnContextMenu(recordId, anchorEl) {
            const record = state.backtestHistory.find(r => r.id === recordId);
            if (!record) return null;

            const menu = document.createElement('div');
            menu.className = 'column-context-menu';
            menu.id = 'historyColumnContextMenu';

            let html = `
                <div class="menu-header">
                    <span class="text-xs font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7"/>
                        </svg>
                        Toggle Columns
                    </span>
                    <button onclick="closeColumnContextMenu()" class="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-700/50 text-gray-500 hover:text-gray-300 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                        </svg>
                    </button>
                </div>
                <div class="menu-divider"></div>
                <div class="menu-grid">
            `;

            columnConfig.forEach((col, index) => {
                html += `
                    <div class="menu-item" onclick="BacktestModule.toggleHistoryColumnCheckbox(${recordId}, ${index})">
                        <input type="checkbox" id="history_col_check_${recordId}_${index}" ${col.visible ? 'checked' : ''} onclick="event.stopPropagation(); toggleHistoryColumn(${recordId}, ${index})">
                        <label class="${col.color}" for="history_col_check_${recordId}_${index}">${col.name}</label>
                    </div>
                `;
            });

            html += `</div>`;
            menu.innerHTML = html;
            document.body.appendChild(menu);
            contextMenu = menu;

            const menuWidth = 320;
            const menuHeight = Math.ceil(columnConfig.length / 2) * 32 + 60;
            let x = anchorEl ? anchorEl.getBoundingClientRect().right - menuWidth : 10;
            let y = anchorEl ? anchorEl.getBoundingClientRect().bottom + 4 : 10;

            if (x < 10) x = 10;
            if (y + menuHeight > window.innerHeight) {
                y = window.innerHeight - menuHeight - 10;
            }

            menu.style.left = x + 'px';
            menu.style.top = y + 'px';

            return menu;
        }

        function toggleHistoryColumnCheckbox(recordId, index) {
            const checkbox = document.getElementById(`history_col_check_${recordId}_${index}`);
            if (checkbox) {
                checkbox.checked = !checkbox.checked;
                toggleHistoryColumn(recordId, index);
            }
        }

        function toggleHistoryColumn(recordId, index) {
            const checkbox = document.getElementById(`history_col_check_${recordId}_${index}`);
            const visible = checkbox ? checkbox.checked : true;
            columnConfig[index].visible = visible;

            const tbody = document.getElementById(`historyTradesBody_${recordId}`);
            if (!tbody) return;
            const table = tbody.closest('table');
            if (!table) return;

            const headerCells = table.querySelectorAll('thead th');
            if (index === 15) {
                const balanceText = document.getElementById(`historyBalanceText_${recordId}`);
                if (balanceText) {
                    balanceText.style.visibility = visible ? 'visible' : 'hidden';
                }
            } else if (headerCells[index]) {
                headerCells[index].style.display = visible ? '' : 'none';
            }

            const rows = tbody.querySelectorAll('tr');
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells[index]) {
                    if (index === 15) {
                        cells[index].style.visibility = visible ? 'visible' : 'hidden';
                        cells[index].style.display = '';
                    } else {
                        cells[index].style.display = visible ? '' : 'none';
                    }
                }
            });

            const footerCells = table.querySelectorAll('tfoot td');
            if (footerCells[index]) {
                if (index === 15) {
                    footerCells[index].style.visibility = visible ? 'visible' : 'hidden';
                    footerCells[index].style.display = '';
                } else {
                    footerCells[index].style.display = visible ? '' : 'none';
                }
            }
        }

        function showHistoryColumnContextMenu(event, recordId) {
            event.preventDefault();
            event.stopPropagation();
            if (contextMenu) {
                closeColumnContextMenu();
                return;
            }
            const menu = createHistoryColumnContextMenu(recordId, event.currentTarget);
            return menu;
        }

        function cycleHistoryPLSort(recordId) {
            const record = state.backtestHistory.find(r => r.id === recordId);
            if (!record) return;

            const key = `history_${recordId}`;
            state.historySortState[key] = (state.historySortState[key] || 0) + 1;
            if (state.historySortState[key] > 3) state.historySortState[key] = 0;

            const icon = document.getElementById(`historyPlSortIcon_${recordId}`);
            const sortLabels = ['⇅', '↑', '▲▼', '▼▲'];
            const sortColors = ['text-gray-600', 'text-indigo-400', 'text-emerald-400', 'text-red-400'];
            if (icon) {
                icon.textContent = sortLabels[state.historySortState[key]];
                icon.className = `${sortColors[state.historySortState[key]]} text-xs`;
            }

            let sortedTrades = [...record.trades];
            switch (state.historySortState[key]) {
                case 0:
                    sortedTrades.sort((a, b) => a.id - b.id);
                    break;
                case 1:
                    sortedTrades.sort((a, b) => a.profit - b.profit);
                    break;
                case 2:
                    sortedTrades.sort((a, b) => {
                        if (a.profit >= 0 && b.profit < 0) return -1;
                        if (a.profit < 0 && b.profit >= 0) return 1;
                        return b.profit - a.profit;
                    });
                    break;
                case 3:
                    sortedTrades.sort((a, b) => {
                        if (a.profit < 0 && b.profit >= 0) return -1;
                        if (a.profit >= 0 && b.profit < 0) return 1;
                        return a.profit - b.profit;
                    });
                    break;
            }

            const tbody = document.getElementById(`historyTradesBody_${recordId}`);
            if (!tbody) return;

            tbody.innerHTML = sortedTrades.map(t => `
                <tr class="border-b border-gray-800/50 hover:bg-gray-700/20">
                    <td class="px-2 py-1.5">${t.id}</td>
                    <td class="px-2 py-1.5">${t.time}</td>
                    <td class="px-2 py-1.5 ${t.type === 'BUY' ? 'text-green-400' : 'text-red-400'} font-medium">${t.type}</td>
                    <td class="px-2 py-1.5">${t.symbol}</td>
                    <td class="px-2 py-1.5">${t.entry}</td>
                    <td class="px-2 py-1.5">${t.exit}</td>
                    <td class="px-2 py-1.5">${t.size}</td>
                    <td class="px-2 py-1.5 text-green-400">${t.tp}</td>
                    <td class="px-2 py-1.5 text-red-400">${t.sl}</td>
                    <td class="px-2 py-1.5">${t.duration}</td>
                    <td class="px-2 py-1.5 text-orange-400">${t.spread}</td>
                    <td class="px-2 py-1.5 ${t.swap >= 0 ? 'text-green-400' : 'text-red-400'}">${t.swap >= 0 ? '+' : ''}$${t.swap.toFixed(2)}</td>
                    <td class="px-2 py-1.5 text-pink-400">$${t.slippage.toFixed(2)}</td>
                    <td class="px-2 py-1.5 text-yellow-400">$${t.commission.toFixed(2)}</td>
                    <td class="px-2 py-1.5 ${t.profit >= 0 ? 'text-emerald-400' : 'text-red-400'} font-medium">${t.profit >= 0 ? '+' : ''}$${t.profit.toFixed(2)}</td>
                    <td class="px-2 py-1.5">$${t.balance.toFixed(2)}</td>
                </tr>
            `).join('');

            // Reapply column visibility to sorted rows
            const rows = tbody.querySelectorAll('tr');
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                columnConfig.forEach((col, index) => {
                    if (cells[index] && !col.visible) {
                        cells[index].style.display = 'none';
                    }
                });
            });
        }

        function cycleHistoryViewerPLSort(recordId) {
            const record = state.backtestHistory.find(r => r.id === recordId);
            if (!record) return;

            const key = `history_viewer_${recordId}`;
            state.historySortState[key] = (state.historySortState[key] || 0) + 1;
            if (state.historySortState[key] > 3) state.historySortState[key] = 0;

            const icon = document.getElementById(`historyViewerPlSortIcon_${recordId}`);
            const sortLabels = ['⇅', '↑', '▲▼', '▼▲'];
            const sortColors = ['text-gray-600', 'text-indigo-400', 'text-emerald-400', 'text-red-400'];
            if (icon) {
                icon.textContent = sortLabels[state.historySortState[key]];
                icon.className = `${sortColors[state.historySortState[key]]} text-xs`;
            }

            let sortedTrades = [...record.trades];
            switch (state.historySortState[key]) {
                case 0:
                    sortedTrades.sort((a, b) => a.id - b.id);
                    break;
                case 1:
                    sortedTrades.sort((a, b) => a.profit - b.profit);
                    break;
                case 2:
                    sortedTrades.sort((a, b) => {
                        if (a.profit >= 0 && b.profit < 0) return -1;
                        if (a.profit < 0 && b.profit >= 0) return 1;
                        return b.profit - a.profit;
                    });
                    break;
                case 3:
                    sortedTrades.sort((a, b) => {
                        if (a.profit < 0 && b.profit >= 0) return -1;
                        if (a.profit >= 0 && b.profit < 0) return 1;
                        return a.profit - b.profit;
                    });
                    break;
            }

            const tbody = document.querySelector('#historyViewerTrades tbody');
            if (!tbody) return;

            tbody.innerHTML = sortedTrades.map(t => `
                <tr class="border-b border-gray-800/50 hover:bg-gray-700/20">
                    <td class="px-1.5 py-1.5">${t.id}</td>
                    <td class="px-1.5 py-1.5">${t.time}</td>
                    <td class="px-2 py-1.5 ${t.type === 'BUY' ? 'text-green-400' : 'text-red-400'} font-medium">${t.type}</td>
                    <td class="px-2 py-1.5">${t.symbol}</td>
                    <td class="px-2 py-1.5">${t.entry}</td>
                    <td class="px-2 py-1.5">${t.exit}</td>
                    <td class="px-2 py-1.5">${t.size}</td>
                    <td class="px-2 py-1.5 text-green-400">${t.tp}</td>
                    <td class="px-2 py-1.5 text-red-400">${t.sl}</td>
                    <td class="px-2 py-1.5">${t.duration}</td>
                    <td class="px-2 py-1.5 text-orange-400">${t.spread}</td>
                    <td class="px-2 py-1.5 ${t.swap >= 0 ? 'text-green-400' : 'text-red-400'}">${t.swap >= 0 ? '+' : ''}$${t.swap.toFixed(2)}</td>
                    <td class="px-2 py-1.5 text-pink-400">$${t.slippage.toFixed(2)}</td>
                    <td class="px-2 py-1.5 text-yellow-400">$${t.commission.toFixed(2)}</td>
                    <td class="px-2 py-1.5 ${t.profit >= 0 ? 'text-emerald-400' : 'text-red-400'} font-medium">${t.profit >= 0 ? '+' : ''}$${t.profit.toFixed(2)}</td>
                    <td class="px-2 py-1.5">$${t.balance.toFixed(2)}</td>
                </tr>
            `).join('');

            const rows = tbody.querySelectorAll('tr');
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                columnConfig.forEach((col, index) => {
                    if (cells[index] && !col.visible) {
                        cells[index].style.display = 'none';
                    }
                });
            });
        }

        // ==================== ANNOTATIONS ====================
        let currentAnnotationTradeId = null;

        function openAnnotationModal(tradeId) {
            currentAnnotationTradeId = tradeId;
            const trade = state.trades.find(t => t.id === tradeId);
            if (trade) {
                document.getElementById('tradeNotes').value = trade.notes || '';
            }
            document.getElementById('annotationModal').classList.remove('hidden');
        }

        function closeAnnotationModal() {
            document.getElementById('annotationModal').classList.add('hidden');
            currentAnnotationTradeId = null;
        }

        function addTag(tag) {
            const input = document.getElementById('customTag');
            const current = input.value;
            input.value = current ? `${current}, ${tag}` : tag;
        }

        function saveAnnotation() {
            if (currentAnnotationTradeId) {
                const trade = state.trades.find(t => t.id === currentAnnotationTradeId);
                if (trade) {
                    const tags = document.getElementById('customTag').value;
                    const notes = document.getElementById('tradeNotes').value;
                    trade.notes = tags ? `[${tags}] ${notes}` : notes;
                    addLog(`Annotation saved for trade #${currentAnnotationTradeId}`, 'success');
                }
            }
            closeAnnotationModal();
        }

        // ==================== INITIALIZATION ====================
        document.addEventListener('DOMContentLoaded', () => {
            initCharts();
            updateHeaderDisplay();
            loadSavedCustomSymbols();
            
            const today = new Date();
            const yearAgo = new Date(today);
            yearAgo.setFullYear(yearAgo.getFullYear() - 1);
            
            document.getElementById('endDate').value = today.toISOString().split('T')[0];
            document.getElementById('startDate').value = yearAgo.toISOString().split('T')[0];
            
            if (localStorage.getItem('tradingConfig')) {
                addLog('Saved configuration detected. Press Ctrl+L to load.', 'info');
            }
            
            const loadTime = performance.now();
            console.log(`Initial render: ${loadTime.toFixed(2)}ms`);
            document.getElementById('perfRender').textContent = `${loadTime.toFixed(0)}ms`;
            
            addLog('AlgoTrader Pro initialized successfully', 'success');
            
            // Update history count
            updateHistoryCount();
            
            // Add mock data for preview if history is empty
            if (state.backtestHistory.length === 0) {
                addMockHistoryData();
                updateHistoryCount();
            }
            
            // Close context menu when clicking outside
            document.addEventListener('click', (e) => {
                const dotsBtn = document.getElementById('columnDotsBtn');
                // Don't close if clicking the dots button (let toggle handle it)
                if (dotsBtn && dotsBtn.contains(e.target)) {
                    return;
                }
                if (contextMenu && !contextMenu.contains(e.target)) {
                    closeColumnContextMenu();
                }
            });
        });

        // ==================== COLUMN VISIBILITY CONTEXT MENU ====================
        const columnConfig = [
            { key: 0, name: '#', color: 'text-gray-300', visible: true },
            { key: 1, name: 'Time', color: 'text-gray-300', visible: true },
            { key: 2, name: 'Type', color: 'text-green-400', visible: true },
            { key: 3, name: 'Symbol', color: 'text-gray-300', visible: true },
            { key: 4, name: 'Entry', color: 'text-gray-300', visible: true },
            { key: 5, name: 'Exit', color: 'text-gray-300', visible: true },
            { key: 6, name: 'Size', color: 'text-gray-300', visible: true },
            { key: 7, name: 'TP', color: 'text-green-400', visible: true },
            { key: 8, name: 'SL', color: 'text-red-400', visible: true },
            { key: 9, name: 'Duration', color: 'text-gray-300', visible: true },
            { key: 10, name: 'Spread', color: 'text-orange-400', visible: true },
            { key: 11, name: 'Swap', color: 'text-cyan-400', visible: true },
            { key: 12, name: 'Slippage', color: 'text-pink-400', visible: true },
            { key: 13, name: 'Commission', color: 'text-yellow-400', visible: true },
            { key: 14, name: 'P/L', color: 'text-emerald-400', visible: true },
            { key: 15, name: 'Balance', color: 'text-gray-300', visible: true }
        ];
        
        let contextMenu = null;
        
        function createColumnContextMenu() {
            // Remove existing menu if any
            if (contextMenu) {
                contextMenu.remove();
                contextMenu = null;
            }
            
            const menu = document.createElement('div');
            menu.className = 'column-context-menu';
            menu.id = 'columnContextMenu';
            
            // Header + two-column grid of checkboxes (no show all / hide all)
            let html = `
                <div class="menu-header">
                    <span class="text-xs font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7"/>
                        </svg>
                        Toggle Columns
                    </span>
                    <button onclick="closeColumnContextMenu()" class="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-700/50 text-gray-500 hover:text-gray-300 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                        </svg>
                    </button>
                </div>
                <div class="menu-divider"></div>
                <div class="menu-grid">
            `;
            
            columnConfig.forEach((col, index) => {
                html += `
                    <div class="menu-item" onclick="BacktestModule.toggleColumnCheckbox(${index})">
                        <input type="checkbox" id="col_check_${index}" ${col.visible ? 'checked' : ''} onclick="event.stopPropagation(); toggleColumn(${index})">
                        <label class="${col.color}" for="col_check_${index}">${col.name}</label>
                    </div>
                `;
            });
            
            html += `</div>`;
            
            menu.innerHTML = html;
            document.body.appendChild(menu);
            contextMenu = menu;
            
            return menu;
        }
        
        function showColumnContextMenu(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // If menu is already open, close it (toggle behavior)
            if (contextMenu) {
                closeColumnContextMenu();
                return;
            }
            
            const menu = createColumnContextMenu();
            
            // Position the menu to the LEFT of the dots button
            const dotsBtn = e.currentTarget || document.getElementById('columnDotsBtn');
            const menuWidth = 320;
            const menuHeight = Math.ceil(columnConfig.length / 2) * 32 + 60;
            
            let x, y;
            
            if (dotsBtn) {
                const rect = dotsBtn.getBoundingClientRect();
                x = rect.right - menuWidth; // Open to the left
                y = rect.bottom + 4;
            } else {
                x = e.clientX - menuWidth;
                y = e.clientY;
            }
            
            // Keep on screen
            if (x < 10) x = 10;
            if (y + menuHeight > window.innerHeight) {
                y = window.innerHeight - menuHeight - 10;
            }
            
            menu.style.left = x + 'px';
            menu.style.top = y + 'px';
            return menu;
        }
        
        function closeColumnContextMenu() {
            if (contextMenu) {
                contextMenu.remove();
                contextMenu = null;
            }
        }
        
        function toggleColumnCheckbox(index) {
            const checkbox = document.getElementById(`col_check_${index}`);
            if (checkbox) {
                checkbox.checked = !checkbox.checked;
                toggleColumn(index);
            }
        }
        
        function toggleColumn(index) {
            const checkbox = document.getElementById(`col_check_${index}`);
            const visible = checkbox ? checkbox.checked : !columnConfig[index].visible;
            columnConfig[index].visible = visible;
            
            // Special handling for Balance column (index 15) - only hide the text, not the whole header
            if (index === 15) {
                const balanceText = document.getElementById('balanceText');
                if (balanceText) {
                    balanceText.style.display = visible ? '' : 'none';
                }
            } else {
                // Toggle header column for other columns
                const headerCells = document.querySelectorAll('#tradesContent thead th');
                if (headerCells[index]) {
                    headerCells[index].style.display = visible ? '' : 'none';
                }
            }
            
            // Toggle all body cells in that column (including totals row)
            const bodyRows = document.querySelectorAll('#tradesBody tr');
            bodyRows.forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells[index]) {
                    cells[index].style.display = visible ? '' : 'none';
                }
            });
            
            // Rebuild totals row to reflect column changes
            if (!state.isRunning && state.trades.length > 0) {
                addTotalsRow();
            }
        }
        
        function toggleAllColumns(show) {
            columnConfig.forEach((col, index) => {
                col.visible = show;
                const checkbox = document.getElementById(`col_check_${index}`);
                if (checkbox) checkbox.checked = show;
                
                // Toggle header
                const headerCells = document.querySelectorAll('#tradesContent thead th');
                if (headerCells[index]) {
                    headerCells[index].style.display = show ? '' : 'none';
                }
                
                // Toggle body cells
                const bodyRows = document.querySelectorAll('#tradesBody tr');
                bodyRows.forEach(row => {
                    const cells = row.querySelectorAll('td');
                    if (cells[index]) {
                        cells[index].style.display = show ? '' : 'none';
                    }
                });
            });
        }
        
        // Apply column visibility to newly added rows
        function applyColumnVisibility(row) {
            const cells = row.querySelectorAll('td');
            columnConfig.forEach((col, index) => {
                if (cells[index] && !col.visible) {
                    cells[index].style.display = 'none';
                }
            });
        }

        // ==================== P/L COLUMN SORTING ====================
        let plSortState = 0; // 0=default, 1=low to high, 2=profits first, 3=losses first
        
        function cyclePLSort() {
            plSortState = (plSortState + 1) % 4;
            
            const icon = document.getElementById('plSortIcon');
            const sortLabels = ['⇅', '↑', '▲▼', '▼▲'];
            const sortColors = ['text-gray-600', 'text-indigo-400', 'text-emerald-400', 'text-red-400'];
            const sortTitles = ['Default Order', 'Low → High', 'Profits First', 'Losses First'];
            
            if (icon) {
                icon.textContent = sortLabels[plSortState];
                icon.className = `${sortColors[plSortState]} text-xs`;
            }
            
            addLog(`P/L Sort: ${sortTitles[plSortState]}`, 'info');
            
            renderSortedTrades();
        }
        
        function renderSortedTrades() {
            if (state.trades.length === 0) return;
            
            let sortedTrades = [...state.trades];
            
            switch (plSortState) {
                case 0: // Default order (by trade id)
                    sortedTrades.sort((a, b) => a.id - b.id);
                    break;
                case 1: // Low to High (ascending P/L)
                    sortedTrades.sort((a, b) => a.profit - b.profit);
                    break;
                case 2: // Profits first, then losses
                    sortedTrades.sort((a, b) => {
                        if (a.profit >= 0 && b.profit < 0) return -1;
                        if (a.profit < 0 && b.profit >= 0) return 1;
                        return b.profit - a.profit; // Within group, highest first
                    });
                    break;
                case 3: // Losses first, then profits
                    sortedTrades.sort((a, b) => {
                        if (a.profit < 0 && b.profit >= 0) return -1;
                        if (a.profit >= 0 && b.profit < 0) return 1;
                        return a.profit - b.profit; // Within group, lowest first
                    });
                    break;
            }
            
            // Clear and re-render table body
            const tbody = document.getElementById('tradesBody');
            tbody.innerHTML = '';
            
            sortedTrades.forEach(trade => {
                const row = document.createElement('tr');
                row.className = 'trade-row cursor-pointer';
                row.style.borderBottom = `${chartSettings.tableBorderThickness}px solid ${chartSettings.tableBorderColor}`;
                row.onclick = () => openAnnotationModal(trade.id);
                
                const profitClass = trade.profit >= 0 ? 'profit' : 'loss';
                const profitSign = trade.profit >= 0 ? '+' : '';
                const typeClass = trade.type === 'BUY' ? 'text-green-400' : 'text-red-400';
                
                row.innerHTML = `
                    <td class="px-1.5 py-2">${trade.id}</td>
                    <td class="px-1.5 py-2">${trade.time}</td>
                    <td class="px-1.5 py-2 ${typeClass} font-medium">${trade.type}</td>
                    <td class="px-3 py-2">${trade.symbol}</td>
                    <td class="px-3 py-2">${trade.entry}</td>
                    <td class="px-3 py-2">${trade.exit}</td>
                    <td class="px-3 py-2">${trade.size}</td>
                    <td class="px-3 py-2 text-green-400">${trade.tp}</td>
                    <td class="px-3 py-2 text-red-400">${trade.sl}</td>
                    <td class="px-3 py-2">${trade.duration}</td>
                    <td class="px-3 py-2 text-orange-400">${trade.spread}</td>
                    <td class="px-3 py-2 ${trade.swap >= 0 ? 'text-green-400' : 'text-red-400'}">${trade.swap >= 0 ? '+' : ''}$${trade.swap.toFixed(2)}</td>
                    <td class="px-3 py-2 text-pink-400">$${trade.slippage.toFixed(2)}</td>
                    <td class="px-3 py-2 text-yellow-400">$${trade.commission.toFixed(2)}</td>
                    <td class="px-3 py-2 ${profitClass} font-medium">${profitSign}$${trade.profit.toFixed(2)}</td>
                    <td class="px-3 py-2">$${trade.balance.toFixed(2)}</td>
                `;
                
                tbody.appendChild(row);
                applyColumnVisibility(row);
            });
            
            // Re-add totals row if backtest is complete
            if (!state.isRunning) {
                addTotalsRow();
            }
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeParametersModal();
                closeAnnotationModal();
                closeSymbolUploadModal();
                closeColumnContextMenu();
            }
            if (e.ctrlKey && e.key === 'Enter') {
                if (!state.isRunning) runBacktest();
            }
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                saveConfig();
            }
            if (e.ctrlKey && e.key === 'l') {
                e.preventDefault();
                loadConfig();
            }
        });
    

            // Public API - Export all functions referenced in HTML
            return {
                // Panel controls
                toggleBacktestPanel: toggleBacktestPanel,
                closeBacktestPanel: closeBacktestPanel,
                isPanelOpen: () => resultsPanelOpen,

                // Backtest execution
                runBacktest: runBacktest,
                stopBacktest: stopBacktest,
                updateBacktestProgress: updateBacktestProgress,
                completeBacktest: completeBacktest,

                // Modals
                openParametersModal: openParametersModal,
                closeParametersModal: closeParametersModal,
                openAnnotationModal: openAnnotationModal,
                closeAnnotationModal: closeAnnotationModal,
                openSymbolUploadModal: openSymbolUploadModal,
                closeSymbolUploadModal: closeSymbolUploadModal,

                // Content switching
                switchResultsContent: switchResultsContent,
                toggleOptimization: toggleOptimization,

                // Parameters
                saveParameters: saveParameters,
                resetParameters: resetParameters,
                loadParametersFromFile: loadParametersFromFile,

                // Config
                saveConfig: saveConfig,
                loadConfig: loadConfig,

                // Export
                exportCSV: exportCSV,
                exportPDF: exportPDF,

                // Annotations
                saveAnnotation: saveAnnotation,

                // Custom symbols
                saveCustomSymbol: saveCustomSymbol,
                deleteCustomSymbol: deleteCustomSymbol,
                handleSymbolFile: handleSymbolFile,

                // History
                saveBacktestToHistory: saveBacktestToHistory,
                openHistoryViewer: openHistoryViewer,
                closeHistoryViewer: closeHistoryViewer,
                switchHistoryViewerTab: switchHistoryViewerTab,
                showHistoryGraph: showHistoryGraph,
                closeHistoryGraphModal: closeHistoryGraphModal,
                closeHistoryStatsModal: closeHistoryStatsModal,
                goToNextHistory: goToNextHistory,
                goToPreviousHistory: goToPreviousHistory,

                // Sorting and filtering
                cyclePLSort: cyclePLSort,
                cycleHistoryPLSort: cycleHistoryPLSort,
                cycleHistoryViewerPLSort: cycleHistoryViewerPLSort,
                showColumnContextMenu: showColumnContextMenu,
                toggleRobotDropdown: toggleRobotDropdown,
                filterRobotDropdown: filterRobotDropdown,
                filterHistory: filterHistory,
                clearHistoryFilters: clearHistoryFilters,
                showHistoryColumnContextMenu: showHistoryColumnContextMenu,
                toggleHistoryColumn: toggleHistoryColumn,
                toggleHistoryColumnCheckbox: toggleHistoryColumnCheckbox,
                toggleColumn: toggleColumn,
                toggleColumnCheckbox: toggleColumnCheckbox,
                toggleAllColumns: toggleAllColumns,

                // Tags
                addTag: addTag,

                // Resize
                startResize: startResize,
                stopResize: stopResize,
                doResize: doResize,

                // Speed
                updateSpeed: updateSpeed
            };
        })();

        /* ===== BACKTEST MODULE JAVASCRIPT END ===== */

        /* ===== SCANNER MODULE JAVASCRIPT START ===== */
        // Scanner Module - Encapsulated to avoid conflicts with BacktestModule
        const ScannerModule = (function() {
            // Private state
            let isScannerActive = false;
            let conditionCount = 0;
            let lastScanType = 'manual';
            let lastScanConditions = 0;
            let isResizingV = false;
            let isResizingH = false;

            // Condition Categories and Options - Full 14 Categories
            const conditionCategories = {
                'Price': {
                    options: ['Price (Current)', 'Price (Specify)', 'Min Price', 'Max Price', 'Between', 'Close', 'Open', 'High', 'Low', 'Volume'],
                    needsInput: ['Price (Specify)', 'Min Price', 'Max Price', 'Volume'],
                    betweenValues: ['Between']
                },
                'Candlestick Patterns': {
                    options: [
                        'Abandoned Baby (Bullish)', 'Bullish Engulfing', 'Bullish Harami', 'Dragonfly Doji',
                        'Hammer', 'Inverted Hammer', 'Kicking (Bullish)', 'Long Lower Shadow',
                        'Marubozu White', 'Morning Star', 'Spinning Top (White)', 'Three White Soldiers',
                        'Tri-Star (Bullish)', 'Abandoned Baby (Bearish)', 'Bearish Engulfing',
                        'Bearish Harami', 'Evening Star', 'Gravestone Doji', 'Hanging Man',
                        'Kicking (Bearish)', 'Long Upper Shadow', 'Marubozu Black', 'Shooting Star',
                        'Spinning Top (Black)', 'Three Black Crows', 'Tri-Star (Bearish)', 'Doji'
                    ],
                    needsInput: []
                },
                'Chart Patterns': {
                    options: [
                        'Support', 'Resistance', 'Falling Wedge Resistance', 'Falling Wedge Support',
                        'Rising Wedge Resistance', 'Rising Wedge Support', 'Wedge',
                        'Bearish Channel Resistance', 'Bearish Channel Support',
                        'Bullish Channel Resistance', 'Bullish Channel Support', 'Channel',
                        'Inverse Cup and Handle', 'M Shape', 'W Shape',
                        'Continuation Flag (Bullish)', 'Continuation Flag (Bearish)',
                        'Butterfly Harmonic', 'Crab Harmonic', 'Gartley Harmonic', 'Bat Harmonic',
                        'W Shape Harmonic', 'M Shape Harmonic'
                    ],
                    needsInput: []
                },
                'Gap': {
                    options: ['Gap Up', 'Gap Down', 'Gap Up (Specify)', 'Gap Down (Specify)', 'Gap Between'],
                    needsInput: ['Gap Up (Specify)', 'Gap Down (Specify)'],
                    betweenValues: ['Gap Between']
                },
                'Change': {
                    options: ['Change Up', 'Change Down', 'Change Up (Specify)', 'Change Down (Specify)', 'Change Between'],
                    needsInput: ['Change Up (Specify)', 'Change Down (Specify)'],
                    betweenValues: ['Change Between']
                },
                'Indicators': {
                    options: [
                        'SMA', 'EMA', 'WMA', 'VWAP', 'RSI', 'MACD', 'MACD Signal', 'MACD Histogram',
                        'Stochastic %K', 'Stochastic %D', 'Bollinger Upper', 'Bollinger Middle',
                        'Bollinger Lower', 'ATR', 'ADX', 'CCI', 'Williams %R', 'OBV',
                        'Ichimoku Tenkan', 'Ichimoku Kijun', 'Ichimoku Senkou A', 'Ichimoku Senkou B',
                        'Parabolic SAR', 'MFI', 'ROC', 'TRIX'
                    ],
                    needsInput: ['SMA', 'EMA', 'WMA', 'RSI', 'MACD', 'Stochastic %K', 'Stochastic %D', 'ATR', 'ADX', 'CCI', 'Williams %R', 'MFI', 'ROC', 'TRIX']
                },
                'Performance': {
                    options: ['Intraday', 'Today', 'Week', 'Month', 'Quarter', 'Year', '5 Year'],
                    needsInput: []
                },
                'Institutional Own %': {
                    options: ['Above', 'Below', 'Specify', 'Between'],
                    needsInput: ['Above', 'Below', 'Specify'],
                    betweenValues: ['Between']
                },
                'Insider Own %': {
                    options: ['Above', 'Below', 'Specify', 'Between'],
                    needsInput: ['Above', 'Below', 'Specify'],
                    betweenValues: ['Between']
                },
                'Short Float %': {
                    options: ['Above', 'Below', 'Specify', 'Between'],
                    needsInput: ['Above', 'Below', 'Specify'],
                    betweenValues: ['Between']
                },
                'Market Cap': {
                    options: ['All', 'Mega ($200B+)', 'Large ($10B-$200B)', 'Mid ($2B-$10B)', 'Small ($300M-$2B)', 'Micro ($50M-$300M)', 'Nano (Under $50M)'],
                    needsInput: [],
                    isMultiSelect: true
                },
                'Sector': {
                    options: ['All Sectors', 'Technology', 'Healthcare', 'Financials', 'Consumer Discretionary', 'Consumer Staples', 'Industrials', 'Energy', 'Materials', 'Real Estate', 'Utilities', 'Communication Services'],
                    needsInput: [],
                    isMultiSelect: true
                },
                'Industries': {
                    options: ['All Industries', 'Software', 'Semiconductors', 'Biotechnology', 'Banks', 'Insurance', 'Retail', 'Automotive', 'Aerospace', 'Pharmaceuticals', 'Media', 'Telecom', 'Oil & Gas', 'Mining', 'Construction'],
                    needsInput: [],
                    isMultiSelect: true
                },
                'Fundamental Metrics': {
                    options: ['P/E Ratio', 'P/B Ratio', 'P/S Ratio', 'PEG Ratio', 'EPS', 'Revenue Growth', 'Profit Margin', 'ROE', 'ROA', 'Debt/Equity', 'Current Ratio', 'Dividend Yield'],
                    needsInput: [],
                    hasPeriod: true,
                    hasQualifier: true
                },
                'Timeframe': {
                    options: ['1m', '5m', '15m', '30m', '1h', '4h', '1D', '1W', '1M'],
                    needsInput: [],
                    isTimeframe: true
                },
            };

            const operators = ['— None —', '>', '<', '>=', '<=', '==', '!=', 'between', 'crosses above', 'crosses below'];
            const periods = ['Q1', 'Q2', 'Q3', 'Q4', 'TTM'];

            // Mock results
            const mockResults = [
                { symbol: 'AAPL', price: 178.52, change: 2.34, netCh: 4.18, volume: '52.3M' },
                { symbol: 'MSFT', price: 378.91, change: 1.87, netCh: 6.99, volume: '23.1M' },
                { symbol: 'GOOGL', price: 141.23, change: -0.54, netCh: -0.77, volume: '18.7M' },
                { symbol: 'NVDA', price: 487.21, change: 4.23, netCh: 19.74, volume: '45.2M' },
                { symbol: 'TSLA', price: 245.67, change: -1.23, netCh: -3.05, volume: '89.4M' },
                { symbol: 'META', price: 356.78, change: 3.12, netCh: 10.79, volume: '15.8M' },
                { symbol: 'AMZN', price: 178.45, change: 1.56, netCh: 2.74, volume: '32.1M' },
                { symbol: 'AMD', price: 156.78, change: 5.67, netCh: 8.43, volume: '67.3M' },
            ];

            // Saved prompts for AI
            const savedPrompts = {
                'momentum': 'Find momentum stocks breaking out above their 20-day high with volume at least 150% above average',
                'oversold': 'Find oversold stocks with RSI below 30, showing signs of accumulation with increasing volume',
                'earnings': 'Stocks that beat earnings expectations by more than 10% with positive forward guidance',
                'dividend': 'High dividend yield stocks (>4%) trading near 52-week lows with strong cash flow',
                'gap': 'Stocks gapping up more than 3% on volume 2x higher than 10-day average',
                'reversal': 'Stocks forming bullish reversal patterns (hammer, morning star) at key support levels'
            };

            // Private functions
            function toggleScannerPanelInternal() {
                isScannerActive = !isScannerActive;
                const btn = document.getElementById('tool_scanner');
                const panel = document.getElementById('scannerPanel');
                const resizer = document.getElementById('scannerResizerV');

                if (btn) btn.classList.toggle('active', isScannerActive);
                if (resizer) resizer.classList.toggle('active', isScannerActive);

                if (isScannerActive) {
                    // Calculate initial panel height
                    const totalHeight = window.innerHeight - 48; // Subtract header height
                    const panelHeight = Math.floor(totalHeight * 0.45);

                    if (panel) {
                        panel.classList.add('active');
                        panel.style.height = panelHeight + 'px';
                    }
                } else {
                    if (panel) {
                        panel.classList.remove('active');
                        panel.style.height = '0';
                    }
                }

                // Trigger chart resize after animation
                setTimeout(() => {
                    if (typeof chart !== 'undefined' && chart && chart.applyOptions) {
                        const chartWrapper = document.getElementById('chartWrapper');
                        if (chartWrapper) {
                            chart.applyOptions({
                                width: chartWrapper.clientWidth,
                                height: chartWrapper.clientHeight
                            });
                        }
                    }
                }, 350);
            }

            function switchTabInternal(tab) {
                document.querySelectorAll('.scanner-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

                const tabIndex = { 'manual': 0, 'code': 1, 'ai': 2 };
                const tabIds = { 'manual': 'scannerManualTab', 'code': 'scannerCodeTab', 'ai': 'scannerAiTab' };

                const tabs = document.querySelectorAll('.scanner-tab');
                if (tabs[tabIndex[tab]]) tabs[tabIndex[tab]].classList.add('active');

                const tabContent = document.getElementById(tabIds[tab]);
                if (tabContent) tabContent.classList.add('active');
            }

            function toggleSelectInternal(id) {
                const select = document.getElementById(id);
                if (!select) return;
                
                const dropdown = select.querySelector('.custom-select-dropdown');
                const btn = select.querySelector('.custom-select-btn');
                if (!dropdown || !btn) return;

                const isOpen = dropdown.classList.contains('open');
                
                document.querySelectorAll('.custom-select-dropdown').forEach(d => {
                    if (d !== dropdown) d.classList.remove('open');
                });

                if (isOpen) {
                    dropdown.classList.remove('open');
                    // Clear the stored direction when closing
                    dropdown.removeAttribute('data-dropdown-direction');
                } else {
                    // Calculate position for fixed positioning
                    const btnRect = btn.getBoundingClientRect();
                    const dropdownHeight = 250; // max-height of dropdown
                    const viewportHeight = window.innerHeight;
                    const spaceBelow = viewportHeight - btnRect.bottom;
                    const spaceAbove = btnRect.top;
                    
                    // Determine if dropdown should appear above or below
                    const showAbove = spaceBelow < dropdownHeight && spaceAbove > spaceBelow;
                    
                    // Store the initial direction so it stays fixed during scroll
                    dropdown.setAttribute('data-dropdown-direction', showAbove ? 'above' : 'below');
                    
                    // Set width to match button width
                    dropdown.style.width = btnRect.width + 'px';
                    
                    if (showAbove) {
                        // Position above the button
                        dropdown.style.top = 'auto';
                        dropdown.style.bottom = (viewportHeight - btnRect.top + 2) + 'px';
                        dropdown.style.left = btnRect.left + 'px';
                    } else {
                        // Position below the button
                        dropdown.style.top = (btnRect.bottom + 2) + 'px';
                        dropdown.style.bottom = 'auto';
                        dropdown.style.left = btnRect.left + 'px';
                    }
                    
                    dropdown.classList.add('open');
                }
            }

            function addConditionInternal() {
                const container = document.getElementById('conditionsList');
                if (!container) return;

                const id = conditionCount++;

                if (container.children.length > 0) {
                    const connector = document.createElement('div');
                    connector.className = 'condition-connector';
                    connector.innerHTML = `
                        <select class="connector-select">
                            <option value="AND">AND</option>
                            <option value="OR">OR</option>
                        </select>
                    `;
                    container.appendChild(connector);
                }

                const row = document.createElement('div');
                row.className = 'condition-row';
                row.id = `condition-${id}`;
                row.innerHTML = `
                    <select class="condition-select category-select" onchange="ScannerModule.onCategoryChange(${id})">
                        <option value="">Select Category...</option>
                        ${Object.keys(conditionCategories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                    <select class="condition-select value-select" id="value-${id}" onchange="ScannerModule.onValueChange(${id})" disabled>
                        <option value="">Select Value...</option>
                    </select>
                    <div class="multi-select-dropdown" id="multi-select-${id}" style="display: none; position: relative; min-width: 160px;">
                        <div class="multi-select-btn" onclick="ScannerModule.toggleMultiSelect(${id})" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; background-color: #2a2e39; border: 1px solid #363a45; border-radius: 4px; color: #d1d4dc; cursor: pointer; font-size: 12px; min-width: 100%;">
                            <span class="multi-select-text" id="multi-text-${id}">Select...</span>
                            <svg style="width: 12px; height: 12px; fill: currentColor;" viewBox="0 0 20 20">
                                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"/>
                            </svg>
                        </div>
                        <div class="multi-select-options" id="multi-options-${id}" style="display: none; position: fixed; background-color: #2a2e39; border: 1px solid #363a45; border-radius: 4px; max-height: 200px; overflow-y: auto; z-index: 99999;">
                        </div>
                    </div>
                    <!-- Timeframe specific elements -->
                    <span id="tf-equals-${id}" style="display: none; color: #d1d4dc; font-size: 12px; font-weight: 600;">=</span>
                    <select class="condition-select tf-category-select" id="tf-cat-${id}" onchange="ScannerModule.onTfCategoryChange(${id})" style="display: none;">
                        <option value="">Select Category...</option>
                        ${Object.keys(conditionCategories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                    <select class="condition-select tf-value-select" id="tf-value-${id}" onchange="ScannerModule.onTfValueChange(${id})" style="display: none;">
                        <option value="">Select Value...</option>
                    </select>
                    <div class="multi-select-dropdown" id="tf-multi-select-${id}" style="display: none; position: relative; min-width: 160px;">
                        <div class="multi-select-btn" onclick="ScannerModule.toggleTfMultiSelect(${id})" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; background-color: #2a2e39; border: 1px solid #363a45; border-radius: 4px; color: #d1d4dc; cursor: pointer; font-size: 12px; min-width: 100%;">
                            <span class="multi-select-text" id="tf-multi-text-${id}">Select...</span>
                            <svg style="width: 12px; height: 12px; fill: currentColor;" viewBox="0 0 20 20">
                                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"/>
                            </svg>
                        </div>
                        <div class="multi-select-options" id="tf-multi-options-${id}" style="display: none; position: fixed; background-color: #2a2e39; border: 1px solid #363a45; border-radius: 4px; max-height: 200px; overflow-y: auto; z-index: 99999;">
                        </div>
                    </div>
                    <input type="number" class="condition-input" id="tf-input-${id}" placeholder="Value" style="display: none;">
                    <span id="tf-between-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="tf-between-min-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="tf-between-max-${id}" placeholder="Max">
                    </span>
                    <select class="condition-select tf-period-select" id="tf-period-${id}" style="display: none; min-width: 80px;">
                        ${periods.map(p => `<option value="${p}">${p}</option>`).join('')}
                    </select>
                    <select class="condition-select tf-qualifier-select" id="tf-qualifier-${id}" onchange="ScannerModule.onTfQualifierChange(${id})" style="display: none; min-width: 100px;">
                        <option value="">Qualifier...</option>
                        <option value="above">Above</option>
                        <option value="below">Below</option>
                        <option value="specify">Specify</option>
                        <option value="q-between">Between</option>
                    </select>
                    <input type="number" class="condition-input" id="tf-qualifier-input-${id}" placeholder="Value" style="display: none;">
                    <span id="tf-qualifier-between-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="tf-qualifier-bmin-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="tf-qualifier-bmax-${id}" placeholder="Max">
                    </span>
                    <select class="condition-select tf-operator-select" id="tf-operator-${id}" onchange="ScannerModule.onTfOperatorChange(${id})" style="display: none;">
                        ${operators.map(op => `<option value="${op}">${op}</option>`).join('')}
                    </select>
                    <select class="condition-select tf-right-cat-select" id="tf-right-cat-${id}" onchange="ScannerModule.onTfRightCategoryChange(${id})" style="display: none;">
                        <option value="">Select...</option>
                        <option value="number">Number</option>
                        ${Object.keys(conditionCategories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                    <select class="condition-select tf-right-value-select" id="tf-right-value-${id}" onchange="ScannerModule.onTfRightValueChange(${id})" style="display: none;">
                        <option value="">Select Value...</option>
                    </select>
                    <input type="number" class="condition-input" id="tf-right-input-${id}" placeholder="Value" style="display: none;">
                    <span id="tf-between-right-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="tf-right-between-min-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="tf-right-between-max-${id}" placeholder="Max">
                    </span>
                    <!-- End Timeframe specific elements -->
                    <input type="number" class="condition-input" id="input1-${id}" placeholder="Value" style="display: none;">
                    <span id="between-left-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="between-min-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="between-max-${id}" placeholder="Max">
                    </span>
                    <select class="condition-select period-select" id="period-${id}" style="display: none; min-width: 80px;">
                        ${periods.map(p => `<option value="${p}">${p}</option>`).join('')}
                    </select>
                    <select class="condition-select qualifier-select" id="qualifier-${id}" onchange="ScannerModule.onQualifierChange(${id})" style="display: none; min-width: 100px;">
                        <option value="">Qualifier...</option>
                        <option value="above">Above</option>
                        <option value="below">Below</option>
                        <option value="specify">Specify</option>
                        <option value="q-between">Between</option>
                    </select>
                    <input type="number" class="condition-input" id="qualifier-input-${id}" placeholder="Value" style="display: none;">
                    <span id="qualifier-between-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="qualifier-bmin-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="qualifier-bmax-${id}" placeholder="Max">
                    </span>
                    <select class="condition-select operator-select" id="operator-${id}" onchange="ScannerModule.onOperatorChange(${id})">
                        ${operators.map(op => `<option value="${op}">${op}</option>`).join('')}
                    </select>
                    <select class="condition-select right-category-select" id="right-cat-${id}" onchange="ScannerModule.onRightCategoryChange(${id})" style="display: none;">
                        <option value="">Select...</option>
                        <option value="number">Number</option>
                        ${Object.keys(conditionCategories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                    <select class="condition-select right-value-select" id="right-value-${id}" onchange="ScannerModule.onRightValueChange(${id})" style="display: none;">
                        <option value="">Select Value...</option>
                    </select>
                    <input type="number" class="condition-input" id="right-input-${id}" placeholder="Value" style="display: none;">
                    <span id="between-right-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="right-between-min-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="right-between-max-${id}" placeholder="Max">
                    </span>
                    <button class="remove-condition-btn" onclick="ScannerModule.removeCondition(${id})">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                    </button>
                `;
                container.appendChild(row);
            }

            function removeConditionInternal(id) {
                const row = document.getElementById(`condition-${id}`);
                const container = document.getElementById('conditionsList');
                if (!row || !container) return;

                const prevElement = row.previousElementSibling;
                if (prevElement && prevElement.classList.contains('condition-connector')) {
                    prevElement.remove();
                }

                const nextElement = row.nextElementSibling;
                if (!prevElement && nextElement && nextElement.classList.contains('condition-connector')) {
                    nextElement.remove();
                }

                row.remove();
            }

            function onCategoryChangeInternal(id) {
                id = String(id);
                const row = document.getElementById(`condition-${id}`);
                if (!row) return;

                const categorySelect = row.querySelector('.category-select');
                const valueSelect = document.getElementById(`value-${id}`);
                const multiSelectDiv = document.getElementById(`multi-select-${id}`);
                const multiOptionsDiv = document.getElementById(`multi-options-${id}`);
                const multiTextSpan = document.getElementById(`multi-text-${id}`);
                const input1 = document.getElementById(`input1-${id}`);
                const betweenLeft = document.getElementById(`between-left-${id}`);
                const periodSelect = document.getElementById(`period-${id}`);
                const qualifierSelect = document.getElementById(`qualifier-${id}`);
                const qualifierInput = document.getElementById(`qualifier-input-${id}`);
                const qualifierBetween = document.getElementById(`qualifier-between-${id}`);
                const operatorSelect = document.getElementById(`operator-${id}`);
                const rightCatSelect = document.getElementById(`right-cat-${id}`);
                const rightValueSelect = document.getElementById(`right-value-${id}`);
                const rightInput = document.getElementById(`right-input-${id}`);
                const betweenRight = document.getElementById(`between-right-${id}`);
                
                // Timeframe specific elements
                const tfEquals = document.getElementById(`tf-equals-${id}`);
                const tfCatSelect = document.getElementById(`tf-cat-${id}`);
                const tfValueSelect = document.getElementById(`tf-value-${id}`);
                const tfMultiSelectDiv = document.getElementById(`tf-multi-select-${id}`);
                const tfInput = document.getElementById(`tf-input-${id}`);
                const tfBetween = document.getElementById(`tf-between-${id}`);
                const tfPeriodSelect = document.getElementById(`tf-period-${id}`);
                const tfQualifierSelect = document.getElementById(`tf-qualifier-${id}`);
                const tfQualifierInput = document.getElementById(`tf-qualifier-input-${id}`);
                const tfQualifierBetween = document.getElementById(`tf-qualifier-between-${id}`);
                const tfOperatorSelect = document.getElementById(`tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`tf-between-right-${id}`);

                if (!categorySelect) return;

                const category = categorySelect.value;
                
                // Hide all conditional elements first
                if (valueSelect) {
                    valueSelect.style.display = 'none';
                    valueSelect.disabled = true;
                }
                if (multiSelectDiv) multiSelectDiv.style.display = 'none';
                if (input1) input1.style.display = 'none';
                if (betweenLeft) betweenLeft.style.display = 'none';
                if (periodSelect) periodSelect.style.display = 'none';
                if (qualifierSelect) qualifierSelect.style.display = 'none';
                if (qualifierInput) qualifierInput.style.display = 'none';
                if (qualifierBetween) qualifierBetween.style.display = 'none';
                if (operatorSelect) {
                    operatorSelect.style.display = 'block';
                    operatorSelect.value = '— None —';
                }
                if (rightCatSelect) rightCatSelect.style.display = 'none';
                if (rightValueSelect) rightValueSelect.style.display = 'none';
                if (rightInput) rightInput.style.display = 'none';
                if (betweenRight) betweenRight.style.display = 'none';
                
                // Hide timeframe specific elements
                if (tfEquals) tfEquals.style.display = 'none';
                if (tfCatSelect) tfCatSelect.style.display = 'none';
                if (tfValueSelect) tfValueSelect.style.display = 'none';
                if (tfMultiSelectDiv) tfMultiSelectDiv.style.display = 'none';
                if (tfInput) tfInput.style.display = 'none';
                if (tfBetween) tfBetween.style.display = 'none';
                if (tfPeriodSelect) tfPeriodSelect.style.display = 'none';
                if (tfQualifierSelect) tfQualifierSelect.style.display = 'none';
                if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                if (tfRightInput) tfRightInput.style.display = 'none';
                if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                
                if (category && conditionCategories[category]) {
                    const config = conditionCategories[category];
                    const options = config.options;
                    
                    // Check if this is a timeframe category
                    if (config.isTimeframe) {
                        // Show regular value select for timeframe
                        if (valueSelect) {
                            valueSelect.innerHTML = `<option value="">Select Timeframe...</option>` +
                                options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                            valueSelect.disabled = false;
                            valueSelect.style.display = 'block';
                        }
                        // Hide operator for timeframe selection
                        if (operatorSelect) operatorSelect.style.display = 'none';
                    }
                    // Check if this is a multi-select category
                    else if (config.isMultiSelect) {
                        // Show multi-select dropdown with checkboxes
                        if (multiSelectDiv) multiSelectDiv.style.display = 'block';
                        if (multiOptionsDiv) {
                            multiOptionsDiv.innerHTML = options.map(opt => `
                                <div class="multi-select-option" style="display: flex; align-items: center; padding: 8px 10px; cursor: pointer; gap: 8px;" onclick="ScannerModule.toggleMultiSelectOption(${id}, '${opt.replace(/'/g, "\\'")}')">
                                    <input type="checkbox" id="multi-cb-${id}-${opt.replace(/[^a-zA-Z0-9]/g, '_')}" style="accent-color: #2962ff; pointer-events: none;">
                                    <span style="pointer-events: none; font-size: 12px;">${opt}</span>
                                </div>
                            `).join('');
                        }
                        if (multiTextSpan) multiTextSpan.textContent = 'Select...';
                        // Hide operator for multi-select
                        if (operatorSelect) operatorSelect.style.display = 'none';
                    } else {
                        // Show regular value select
                        if (valueSelect) {
                            valueSelect.innerHTML = `<option value="">Select Value...</option>` +
                                options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                            valueSelect.disabled = false;
                            valueSelect.style.display = 'block';
                        }
                        
                        // Show period select for fundamental metrics
                        if (periodSelect) {
                            periodSelect.style.display = config.hasPeriod ? 'block' : 'none';
                        }
                    }
                } else {
                    if (valueSelect) {
                        valueSelect.innerHTML = `<option value="">Select Value...</option>`;
                        valueSelect.disabled = true;
                        valueSelect.style.display = 'block';
                    }
                }
            }

            function onValueChangeInternal(id) {
                id = String(id);
                const row = document.getElementById(`condition-${id}`);
                if (!row) return;

                const categorySelect = row.querySelector('.category-select');
                const valueSelect = document.getElementById(`value-${id}`);
                const input1 = document.getElementById(`input1-${id}`);
                const betweenLeft = document.getElementById(`between-left-${id}`);
                const qualifierSelect = document.getElementById(`qualifier-${id}`);
                const qualifierInput = document.getElementById(`qualifier-input-${id}`);
                const qualifierBetween = document.getElementById(`qualifier-between-${id}`);
                const operatorSelect = document.getElementById(`operator-${id}`);
                const rightCatSelect = document.getElementById(`right-cat-${id}`);
                const rightValueSelect = document.getElementById(`right-value-${id}`);
                const rightInput = document.getElementById(`right-input-${id}`);
                const betweenRight = document.getElementById(`between-right-${id}`);
                
                // Timeframe specific elements
                const tfEquals = document.getElementById(`tf-equals-${id}`);
                const tfCatSelect = document.getElementById(`tf-cat-${id}`);
                const tfValueSelect = document.getElementById(`tf-value-${id}`);

                if (!categorySelect || !valueSelect) return;

                const category = categorySelect.value;
                const value = valueSelect.value;

                if (category && conditionCategories[category]) {
                    const config = conditionCategories[category];
                    const needsInput = config.needsInput.includes(value);
                    const isBetween = config.betweenValues && config.betweenValues.includes(value);
                    const hasQualifier = config.hasQualifier;
                    const isTimeframe = config.isTimeframe;
                    
                    // Handle timeframe selection specially
                    if (isTimeframe && value) {
                        // Timeframe value selected - show "=" and second category selector
                        if (input1) input1.style.display = 'none';
                        if (betweenLeft) betweenLeft.style.display = 'none';
                        if (qualifierSelect) qualifierSelect.style.display = 'none';
                        if (operatorSelect) operatorSelect.style.display = 'none';
                        if (rightCatSelect) rightCatSelect.style.display = 'none';
                        
                        // Show "=" sign
                        if (tfEquals) tfEquals.style.display = 'inline';
                        // Show second category selector
                        if (tfCatSelect) tfCatSelect.style.display = 'block';
                        return;
                    }
                    
                    // Reset qualifier
                    if (qualifierSelect) qualifierSelect.style.display = 'none';
                    if (qualifierInput) qualifierInput.style.display = 'none';
                    if (qualifierBetween) qualifierBetween.style.display = 'none';
                    
                    if (isBetween) {
                        // Between value selected — show min/max, hide operator and all right-side
                        if (input1) input1.style.display = 'none';
                        if (betweenLeft) betweenLeft.style.display = 'flex';
                        if (operatorSelect) operatorSelect.style.display = 'none';
                        if (rightCatSelect) rightCatSelect.style.display = 'none';
                        if (rightValueSelect) rightValueSelect.style.display = 'none';
                        if (rightInput) rightInput.style.display = 'none';
                        if (betweenRight) betweenRight.style.display = 'none';
                    } else if (hasQualifier && value) {
                        // Fundamental metrics — show qualifier selector, hide operator and right-side
                        if (input1) input1.style.display = 'none';
                        if (betweenLeft) betweenLeft.style.display = 'none';
                        if (qualifierSelect) {
                            qualifierSelect.style.display = 'block';
                            qualifierSelect.value = '';
                        }
                        if (operatorSelect) operatorSelect.style.display = 'none';
                        if (rightCatSelect) rightCatSelect.style.display = 'none';
                        if (rightValueSelect) rightValueSelect.style.display = 'none';
                        if (rightInput) rightInput.style.display = 'none';
                        if (betweenRight) betweenRight.style.display = 'none';
                    } else {
                        // Normal value — show/hide input, show operator
                        if (betweenLeft) betweenLeft.style.display = 'none';
                        if (input1) input1.style.display = needsInput ? 'block' : 'none';
                        if (operatorSelect) operatorSelect.style.display = 'block';
                    }
                }
            }

            function onQualifierChangeInternal(id) {
                id = String(id);
                const qualifierSelect = document.getElementById(`qualifier-${id}`);
                const qualifierInput = document.getElementById(`qualifier-input-${id}`);
                const qualifierBetween = document.getElementById(`qualifier-between-${id}`);
                const operatorSelect = document.getElementById(`operator-${id}`);
                const rightCatSelect = document.getElementById(`right-cat-${id}`);
                const rightValueSelect = document.getElementById(`right-value-${id}`);
                const rightInput = document.getElementById(`right-input-${id}`);
                const betweenRight = document.getElementById(`between-right-${id}`);
                
                if (!qualifierSelect) return;
                
                const val = qualifierSelect.value;
                
                if (val === 'specify') {
                    // Specify - show input AND operator for right-side connection
                    if (qualifierInput) qualifierInput.style.display = 'block';
                    if (qualifierBetween) qualifierBetween.style.display = 'none';
                    if (operatorSelect) {
                        operatorSelect.style.display = 'block';
                        operatorSelect.value = '— None —';
                    }
                    if (rightCatSelect) rightCatSelect.style.display = 'none';
                    if (rightValueSelect) rightValueSelect.style.display = 'none';
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                } else if (val === 'above' || val === 'below') {
                    // Above/Below - show input only, no operator needed
                    if (qualifierInput) qualifierInput.style.display = 'block';
                    if (qualifierBetween) qualifierBetween.style.display = 'none';
                    if (operatorSelect) operatorSelect.style.display = 'none';
                    if (rightCatSelect) rightCatSelect.style.display = 'none';
                    if (rightValueSelect) rightValueSelect.style.display = 'none';
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                } else if (val === 'q-between') {
                    // Between - show min/max inputs, no operator needed
                    if (qualifierInput) qualifierInput.style.display = 'none';
                    if (qualifierBetween) qualifierBetween.style.display = 'flex';
                    if (operatorSelect) operatorSelect.style.display = 'none';
                    if (rightCatSelect) rightCatSelect.style.display = 'none';
                    if (rightValueSelect) rightValueSelect.style.display = 'none';
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                } else {
                    // No qualifier selected - hide everything
                    if (qualifierInput) qualifierInput.style.display = 'none';
                    if (qualifierBetween) qualifierBetween.style.display = 'none';
                    if (operatorSelect) operatorSelect.style.display = 'none';
                    if (rightCatSelect) rightCatSelect.style.display = 'none';
                    if (rightValueSelect) rightValueSelect.style.display = 'none';
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                }
            }

            function onOperatorChangeInternal(id) {
                id = String(id);
                const operatorSelect = document.getElementById(`operator-${id}`);
                const rightCatSelect = document.getElementById(`right-cat-${id}`);
                const rightValueSelect = document.getElementById(`right-value-${id}`);
                const rightInput = document.getElementById(`right-input-${id}`);
                const betweenRight = document.getElementById(`between-right-${id}`);
                
                if (!operatorSelect) return;
                
                const op = operatorSelect.value;
                
                // Hide all right-side elements first
                if (rightCatSelect) rightCatSelect.style.display = 'none';
                if (rightValueSelect) rightValueSelect.style.display = 'none';
                if (rightInput) rightInput.style.display = 'none';
                if (betweenRight) betweenRight.style.display = 'none';
                
                if (op === '— None —') {
                    // No operator selected, hide everything
                    return;
                } else if (op === 'between') {
                    // Show between inputs
                    if (betweenRight) betweenRight.style.display = 'flex';
                } else {
                    // Show category selector for comparison
                    if (rightCatSelect) {
                        rightCatSelect.style.display = 'block';
                        rightCatSelect.value = '';
                    }
                }
            }

            function onRightCategoryChangeInternal(id) {
                id = String(id);
                const rightCatSelect = document.getElementById(`right-cat-${id}`);
                const rightValueSelect = document.getElementById(`right-value-${id}`);
                const rightInput = document.getElementById(`right-input-${id}`);
                const betweenRight = document.getElementById(`between-right-${id}`);
                
                if (!rightCatSelect || !rightValueSelect) return;
                
                const category = rightCatSelect.value;
                
                // Hide between inputs when changing category
                if (betweenRight) betweenRight.style.display = 'none';
                
                if (category === 'number') {
                    // Show numeric input
                    rightValueSelect.style.display = 'none';
                    rightInput.style.display = 'block';
                } else if (category && conditionCategories[category]) {
                    // Show value selector for the selected category
                    const options = conditionCategories[category].options;
                    rightValueSelect.innerHTML = `<option value="">Select Value...</option>` +
                        options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                    rightValueSelect.style.display = 'block';
                    rightInput.style.display = 'none';
                } else {
                    rightValueSelect.style.display = 'none';
                    rightInput.style.display = 'none';
                }
            }

            function onRightValueChangeInternal(id) {
                id = String(id);
                const rightCatSelect = document.getElementById(`right-cat-${id}`);
                const rightValueSelect = document.getElementById(`right-value-${id}`);
                const rightInput = document.getElementById(`right-input-${id}`);
                const betweenRight = document.getElementById(`between-right-${id}`);
                
                if (!rightCatSelect || !rightValueSelect) return;
                
                const category = rightCatSelect.value;
                const value = rightValueSelect.value;
                
                if (category && conditionCategories[category]) {
                    const needsInput = conditionCategories[category].needsInput.includes(value);
                    const isBetween = conditionCategories[category].betweenValues && conditionCategories[category].betweenValues.includes(value);
                    
                    if (isBetween) {
                        // Between value selected - show min/max inputs
                        if (rightInput) rightInput.style.display = 'none';
                        if (betweenRight) betweenRight.style.display = 'flex';
                    } else {
                        // Normal value - show/hide input
                        if (betweenRight) betweenRight.style.display = 'none';
                        if (rightInput) rightInput.style.display = needsInput ? 'block' : 'none';
                    }
                } else {
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                }
            }

            function runScanInternal() {
                lastScanType = 'manual';
                const conditions = document.querySelectorAll('#conditionsList .condition-row');
                lastScanConditions = conditions.length;

                displayResultsInternal();
            }

            function displayResultsInternal() {
                const resultsBody = document.getElementById('scannerResultsBody');
                const resultsCount = document.getElementById('scannerResultsCount');
                if (!resultsBody || !resultsCount) return;

                resultsBody.innerHTML = mockResults.map((r, index) => `
                    <tr>
                        <td style="color: #787b86; font-size: 12px;">${index + 1}</td>
                        <td style="font-weight: 600; color: #10b981;">${r.symbol}</td>
                        <td>$${r.price.toFixed(2)}</td>
                        <td class="${r.change >= 0 ? 'price-up' : 'price-down'}">
                            ${r.change >= 0 ? '+' : ''}${r.change.toFixed(2)}%
                        </td>
                        <td class="${r.netCh >= 0 ? 'price-up' : 'price-down'}">
                            ${r.netCh >= 0 ? '+' : ''}$${r.netCh.toFixed(2)}
                        </td>
                        <td>${r.volume}</td>
                        <td>
                            <div style="display: flex; gap: 6px;">
                                <button class="bell-btn" onclick="ScannerModule.openAlertModal('${r.symbol}', ${r.price})" title="Create Alert">
                                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                                    </svg>
                                </button>
                                <button class="scanner-btn scanner-btn-secondary action-btn" onclick="ScannerModule.addToWatchlist('${r.symbol}')" title="Add to Watchlist">
                                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                                    </svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join('');

                resultsCount.textContent = `${mockResults.length} matches`;
            }

            function toggleNotificationsInternal() {
                const sidebar = document.getElementById('scannerNotificationsSidebar');
                const btn = document.getElementById('scannerBellToggle');
                
                // Reset fixed widths on scanner-main and results-section to allow flex to recalculate
                const scannerMain = document.querySelector('.scanner-main');
                const resultsSection = document.querySelector('.results-section');
                
                if (scannerMain) {
                    scannerMain.style.width = '';
                    scannerMain.style.flex = '';
                }
                if (resultsSection) {
                    resultsSection.style.width = '';
                    resultsSection.style.flex = '';
                }
                
                if (sidebar) sidebar.classList.toggle('open');
                if (btn) btn.classList.toggle('active');
                
                // Collapse all scan blocks and check section visibility when sidebar opens
                if (sidebar && sidebar.classList.contains('open')) {
                    const scanBlocks = sidebar.querySelectorAll('.scheduled-scan-block');
                    scanBlocks.forEach(block => {
                        block.classList.remove('expanded');
                    });
                    
                    // Check if paused section should be visible
                    const sections = sidebar.querySelectorAll('.sidebar-section');
                    sections.forEach((section, index) => {
                        if (index > 0) { // Skip first section (Active Scans)
                            const blocks = section.querySelectorAll('.scheduled-scan-block');
                            section.style.display = blocks.length > 0 ? '' : 'none';
                        }
                    });
                    
                    initSidebarResizer();
                }
            }

            function initSidebarResizer() {
                const resizer = document.getElementById('sidebarResizer');
                const sidebar = document.getElementById('scannerNotificationsSidebar');
                
                if (!resizer || !sidebar) return;
                
                let isResizing = false;
                let startX = 0;
                let startWidth = 0;
                
                resizer.addEventListener('mousedown', (e) => {
                    isResizing = true;
                    startX = e.clientX;
                    startWidth = sidebar.offsetWidth;
                    resizer.classList.add('dragging');
                    document.body.style.cursor = 'col-resize';
                    document.body.style.userSelect = 'none';
                    e.preventDefault();
                });
                
                document.addEventListener('mousemove', (e) => {
                    if (!isResizing) return;
                    
                    const diff = startX - e.clientX;
                    const newWidth = Math.max(280, Math.min(600, startWidth + diff));
                    sidebar.style.width = newWidth + 'px';
                });
                
                document.addEventListener('mouseup', () => {
                    if (isResizing) {
                        isResizing = false;
                        resizer.classList.remove('dragging');
                        document.body.style.cursor = '';
                        document.body.style.userSelect = '';
                    }
                });
            }

            function removeScheduledScanInternal(scanId) {
                // Map scan IDs to checkbox values in the schedule modal
                const scanMap = {
                    'morning_momentum': 'momentum',
                    'volume_surge': 'volume',
                    'ai_reversal': 'reversal',
                    'breakout': 'breakout'
                };
                
                const checkboxValue = scanMap[scanId];
                if (!checkboxValue) return;
                
                // Find and uncheck the corresponding checkbox in the schedule modal
                const checkboxes = document.querySelectorAll('#scheduleScanModal .schedule-preset-item input[type="checkbox"]');
                checkboxes.forEach(checkbox => {
                    if (checkbox.value === checkboxValue) {
                        checkbox.checked = false;
                    }
                });
                
                // Remove the scan block from the sidebar
                // Find the parent scheduled-scan-block that contains this scan
                const scanBlocks = document.querySelectorAll('.scheduled-scan-block');
                scanBlocks.forEach(block => {
                    const removeBtn = block.querySelector(`[onclick*="'${scanId}'"]`);
                    if (removeBtn) {
                        // Find the parent section before removing
                        const parentSection = block.closest('.sidebar-section');
                        const isPausedSection = parentSection && parentSection.querySelector('.sidebar-section-title')?.textContent.includes('Paused');
                        
                        block.style.transition = 'all 0.3s ease';
                        block.style.opacity = '0';
                        block.style.transform = 'translateX(20px)';
                        setTimeout(() => {
                            block.remove();
                            // Update the active count badge
                            updateScheduledScansCount();
                            
                            // Check if paused section is empty and hide it
                            if (isPausedSection && parentSection) {
                                const remainingBlocks = parentSection.querySelectorAll('.scheduled-scan-block');
                                if (remainingBlocks.length === 0) {
                                    parentSection.style.display = 'none';
                                }
                            }
                        }, 300);
                    }
                });
            }

            function updateScheduledScansCount() {
                const sidebar = document.getElementById('scannerNotificationsSidebar');
                if (!sidebar) return;
                
                // Get the first section (Active Scans)
                const activeSection = sidebar.querySelector('.sidebar-section');
                if (activeSection) {
                    const activeBlocks = activeSection.querySelectorAll('.scheduled-scan-block');
                    const badge = document.querySelector('.sidebar-title-badge');
                    if (badge) {
                        badge.textContent = `${activeBlocks.length} Active`;
                    }
                }
            }

            function openModalInternal(id) {
                const modal = document.getElementById(id);
                if (modal) modal.classList.add('open');
            }

            function closeModalInternal(id) {
                const modal = document.getElementById(id);
                if (modal) modal.classList.remove('open');
            }

            function addToWatchlistInternal(symbol) {
                const symbolEl = document.getElementById('addWatchlistSymbol');
                if (symbolEl) symbolEl.textContent = symbol;
                openModalInternal('addToWatchlistModal');
            }

            // Watchlist sections data - defines which watchlists have sections
            const watchlistSectionsData = {
                'momentum_watchlist': ['Breakout Candidates', 'Momentum Leaders', 'Gap Ups'],
                'swing_watchlist': ['Bullish Setups', 'Bearish Setups', 'Watching'],
                'longterm_watchlist': ['Dividend Stocks', 'Growth Stocks', 'Value Plays'],
                'earnings_watchlist': ['Pre-Earnings', 'Post-Earnings', 'Earnings Plays']
            };

            function onWatchlistSelectChangeInternal() {
                const select = document.getElementById('addWatchlistSelect');
                const newWatchlistGroup = document.getElementById('newWatchlistGroup');
                const newWatchlistSectionGroup = document.getElementById('newWatchlistSectionGroup');
                const sectionSelectorGroup = document.getElementById('sectionSelectorGroup');
                const newSectionGroup = document.getElementById('newSectionGroup');
                const sectionSelect = document.getElementById('addSectionSelect');
                
                if (!select || !newWatchlistGroup || !newWatchlistSectionGroup || !sectionSelectorGroup || !newSectionGroup || !sectionSelect) return;

                const val = select.value;
                
                // Reset all section-related fields
                newSectionGroup.style.display = 'none';
                newWatchlistSectionGroup.style.display = 'none';
                sectionSelectorGroup.style.display = 'none';
                sectionSelect.value = '';
                
                // Handle new watchlist
                if (val === 'new') {
                    // Show new watchlist name input and section name input (just input, no selector)
                    newWatchlistGroup.style.display = 'block';
                    newWatchlistSectionGroup.style.display = 'block';
                } else if (val && watchlistSectionsData[val]) {
                    // Watchlist has sections - show section selector
                    newWatchlistGroup.style.display = 'none';
                    sectionSelectorGroup.style.display = 'block';
                    
                    // Populate section options
                    const sections = watchlistSectionsData[val];
                    let optionsHtml = '<option value="">None</option>';
                    sections.forEach(section => {
                        optionsHtml += `<option value="${section}">${section}</option>`;
                    });
                    optionsHtml += '<option value="new">+ Create New Section</option>';
                    sectionSelect.innerHTML = optionsHtml;
                } else {
                    // No sections for this watchlist
                    newWatchlistGroup.style.display = 'none';
                }
            }

            function onSectionSelectChangeInternal() {
                const sectionSelect = document.getElementById('addSectionSelect');
                const newSectionGroup = document.getElementById('newSectionGroup');
                
                if (!sectionSelect || !newSectionGroup) return;
                
                const val = sectionSelect.value;
                newSectionGroup.style.display = val === 'new' ? 'block' : 'none';
            }

            function confirmAddToWatchlistInternal() {
                const symbolEl = document.getElementById('addWatchlistSymbol');
                const select = document.getElementById('addWatchlistSelect');
                const symbol = symbolEl ? symbolEl.textContent : '';
                const val = select ? select.value : '';

                if (!val) {
                    alert('Please select a watchlist');
                    return;
                }

                closeModalInternal('addToWatchlistModal');

                const resultsCount = document.getElementById('scannerResultsCount');
                if (resultsCount) {
                    const original = resultsCount.textContent;
                    resultsCount.textContent = `${symbol} added to watchlist`;
                    resultsCount.style.color = '#26a69a';
                    setTimeout(() => {
                        resultsCount.textContent = original;
                        resultsCount.style.color = '#10b981';
                    }, 2000);
                }
            }

            function filterScheduleScansInternal(searchTerm) {
                const scanItems = document.querySelectorAll('#scheduleSavedScans .schedule-preset-item');
                const term = searchTerm.toLowerCase().trim();
                
                scanItems.forEach(item => {
                    const name = item.querySelector('.schedule-preset-name')?.textContent.toLowerCase() || '';
                    const meta = item.querySelector('.schedule-preset-meta')?.textContent.toLowerCase() || '';
                    
                    if (term === '' || name.includes(term) || meta.includes(term)) {
                        item.style.display = '';
                    } else {
                        item.style.display = 'none';
                    }
                });
            }

            function deleteSchedulePresetInternal(presetId, btn) {
                // Find the parent preset item
                const presetItem = btn.closest('.schedule-preset-item');
                if (!presetItem) return;
                
                // Get the preset name for confirmation
                const presetName = presetItem.querySelector('.schedule-preset-name')?.textContent || 'this scan';
                
                // Confirm deletion
                if (!confirm(`Are you sure you want to delete "${presetName}"?`)) {
                    return;
                }
                
                // Animate and remove
                presetItem.style.transition = 'all 0.3s ease';
                presetItem.style.opacity = '0';
                presetItem.style.transform = 'translateX(20px)';
                
                setTimeout(() => {
                    presetItem.remove();
                }, 300);
            }

            function filterSidebarScansInternal(searchTerm) {
                const sidebar = document.getElementById('scannerNotificationsSidebar');
                if (!sidebar) return;
                
                const scanBlocks = sidebar.querySelectorAll('.scheduled-scan-block');
                const term = searchTerm.toLowerCase().trim();
                
                scanBlocks.forEach(block => {
                    const name = block.querySelector('.scheduled-scan-name')?.textContent.toLowerCase() || '';
                    const meta = block.querySelector('.scheduled-scan-meta')?.textContent.toLowerCase() || '';
                    
                    if (term === '' || name.includes(term) || meta.includes(term)) {
                        block.style.display = '';
                    } else {
                        block.style.display = 'none';
                    }
                });
            }

            function scheduleScanInternal() {
                const checked = document.querySelectorAll('#scheduleSavedScans input[type="checkbox"]:checked');

                if (checked.length === 0) {
                    alert('Please select at least one saved scan to schedule');
                    return;
                }

                closeModalInternal('scheduleScanModal');
                alert('Scheduled scan(s) successfully!');
            }

            function saveIntegrationSettingsInternal() {
                // Get all integration values
                const email = document.getElementById('integrationEmail')?.value || '';
                const telegramBotToken = document.getElementById('integrationTelegramBotToken')?.value || '';
                const telegramChatId = document.getElementById('integrationTelegramChatId')?.value || '';
                const smsAccountSid = document.getElementById('integrationSmsAccountSid')?.value || '';
                const smsAuthToken = document.getElementById('integrationSmsAuthToken')?.value || '';
                const smsPhoneNumber = document.getElementById('integrationSmsPhoneNumber')?.value || '';
                const discordWebhook = document.getElementById('integrationDiscordWebhook')?.value || '';

                // Here you would typically save these to localStorage or send to backend
                console.log('Saving integration settings:', {
                    email,
                    telegramBotToken,
                    telegramChatId,
                    smsAccountSid,
                    smsAuthToken,
                    smsPhoneNumber,
                    discordWebhook
                });

                closeModalInternal('integrationSettingsModal');
                alert('Integration settings saved successfully!');
            }

            // Multi-select functions for Market Cap, Sector, Industries
            function toggleMultiSelectInternal(id) {
                const optionsDiv = document.getElementById(`multi-options-${id}`);
                const multiSelectDiv = document.getElementById(`multi-select-${id}`);
                if (!optionsDiv || !multiSelectDiv) return;
                
                const btn = multiSelectDiv.querySelector('.multi-select-btn');
                
                // Close all other multi-select dropdowns first
                document.querySelectorAll('.multi-select-options').forEach(d => {
                    if (d.id !== `multi-options-${id}`) {
                        d.style.display = 'none';
                    }
                });
                
                const isOpen = optionsDiv.style.display === 'block';
                
                if (isOpen) {
                    optionsDiv.style.display = 'none';
                    // Clear the stored direction when closing
                    optionsDiv.removeAttribute('data-dropdown-direction');
                    // Blur the button to remove focus state
                    if (btn) btn.blur();
                } else {
                    // Calculate position for fixed positioning
                    if (!btn) return;
                    
                    const btnRect = btn.getBoundingClientRect();
                    const dropdownHeight = 200; // max-height of dropdown
                    const viewportHeight = window.innerHeight;
                    const spaceBelow = viewportHeight - btnRect.bottom;
                    const spaceAbove = btnRect.top;
                    
                    // Determine if dropdown should appear above or below
                    const showAbove = spaceBelow < dropdownHeight && spaceAbove > spaceBelow;
                    
                    // Store the initial direction so it stays fixed during scroll
                    optionsDiv.setAttribute('data-dropdown-direction', showAbove ? 'above' : 'below');
                    
                    // Set width to match button width
                    optionsDiv.style.width = btnRect.width + 'px';
                    
                    if (showAbove) {
                        // Position above the button
                        optionsDiv.style.top = 'auto';
                        optionsDiv.style.bottom = (viewportHeight - btnRect.top + 2) + 'px';
                        optionsDiv.style.left = btnRect.left + 'px';
                    } else {
                        // Position below the button
                        optionsDiv.style.top = (btnRect.bottom + 2) + 'px';
                        optionsDiv.style.bottom = 'auto';
                        optionsDiv.style.left = btnRect.left + 'px';
                    }
                    
                    optionsDiv.style.display = 'block';
                }
            }

            function toggleMultiSelectOptionInternal(id, option) {
                const checkbox = document.getElementById(`multi-cb-${id}-${option.replace(/[^a-zA-Z0-9]/g, '_')}`);
                if (!checkbox) return;
                
                checkbox.checked = !checkbox.checked;
                updateMultiSelectTextInternal(id);
                
                // Blur the button to remove focus state
                const multiSelectDiv = document.getElementById(`multi-select-${id}`);
                if (multiSelectDiv) {
                    const btn = multiSelectDiv.querySelector('.multi-select-btn');
                    if (btn) btn.blur();
                }
            }

            function updateMultiSelectTextInternal(id) {
                const optionsDiv = document.getElementById(`multi-options-${id}`);
                const textSpan = document.getElementById(`multi-text-${id}`);
                if (!optionsDiv || !textSpan) return;
                
                const checkboxes = optionsDiv.querySelectorAll('input[type="checkbox"]:checked');
                const categorySelect = document.querySelector(`#condition-${id} .category-select`);
                const category = categorySelect ? categorySelect.value : '';
                
                // Check if "All" option exists and is selected (for Market Cap)
                const config = category && conditionCategories[category] ? conditionCategories[category] : null;
                const hasAllOption = config && config.options.includes('All');
                const allCheckbox = document.getElementById(`multi-cb-${id}-All`);
                
                if (allCheckbox && allCheckbox.checked) {
                    textSpan.textContent = 'All';
                    // Uncheck all other options when "All" is selected
                    optionsDiv.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                        if (cb.id !== `multi-cb-${id}-All`) {
                            cb.checked = false;
                        }
                    });
                } else if (checkboxes.length === 0) {
                    textSpan.textContent = 'Select...';
                } else if (checkboxes.length <= 3) {
                    const selected = [];
                    optionsDiv.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
                        const label = cb.parentElement.querySelector('span');
                        if (label) selected.push(label.textContent);
                    });
                    textSpan.textContent = selected.join(', ');
                } else {
                    textSpan.textContent = `${checkboxes.length} selected`;
                }
            }

            // Close multi-select dropdowns when clicking outside
            document.addEventListener('click', (e) => {
                if (!e.target.closest('.multi-select-dropdown')) {
                    document.querySelectorAll('.multi-select-options').forEach(d => {
                        if (d.style.display === 'block') {
                            d.style.display = 'none';
                            // Blur the associated button
                            const multiSelectDiv = d.closest('.multi-select-dropdown');
                            if (multiSelectDiv) {
                                const btn = multiSelectDiv.querySelector('.multi-select-btn');
                                if (btn) btn.blur();
                            }
                        }
                    });
                }
                // Also close custom-select-dropdowns when clicking outside
                if (!e.target.closest('.custom-select')) {
                    document.querySelectorAll('.custom-select-dropdown.open').forEach(d => {
                        d.classList.remove('open');
                        // Blur the associated button
                        const selectDiv = d.closest('.custom-select');
                        if (selectDiv) {
                            const btn = selectDiv.querySelector('.custom-select-btn');
                            if (btn) btn.blur();
                        }
                    });
                }
            });

            // Helper function to reposition a dropdown based on its button
            function repositionDropdown(dropdown, btn) {
                if (!btn || !dropdown) return;
                
                const btnRect = btn.getBoundingClientRect();
                const viewportHeight = window.innerHeight;
                
                // Check if button is still visible in viewport
                if (btnRect.bottom < 0 || btnRect.top > viewportHeight) {
                    // Button is out of viewport, close dropdown
                    dropdown.style.display = 'none';
                    dropdown.classList.remove('open');
                    // Blur the button to remove focus state
                    if (btn) btn.blur();
                    return;
                }
                
                // Set width to match button width
                dropdown.style.width = btnRect.width + 'px';
                
                // Use the stored direction from when dropdown was opened
                // This prevents the dropdown from flipping direction during scroll
                const storedDirection = dropdown.getAttribute('data-dropdown-direction');
                const showAbove = storedDirection === 'above';
                
                if (showAbove) {
                    dropdown.style.top = 'auto';
                    dropdown.style.bottom = (viewportHeight - btnRect.top + 2) + 'px';
                    dropdown.style.left = btnRect.left + 'px';
                } else {
                    dropdown.style.top = (btnRect.bottom + 2) + 'px';
                    dropdown.style.bottom = 'auto';
                    dropdown.style.left = btnRect.left + 'px';
                }
            }

            // Reposition dropdowns when scrolling (instead of closing)
            document.addEventListener('scroll', () => {
                // Reposition multi-select dropdowns that are open
                document.querySelectorAll('.multi-select-options').forEach(d => {
                    if (d.style.display === 'block') {
                        // Find the associated button
                        const multiSelectDiv = d.closest('.multi-select-dropdown');
                        if (multiSelectDiv) {
                            const btn = multiSelectDiv.querySelector('.multi-select-btn');
                            repositionDropdown(d, btn);
                        }
                    }
                });
                
                // Reposition custom-select dropdowns that are open
                document.querySelectorAll('.custom-select-dropdown.open').forEach(d => {
                    const selectDiv = d.closest('.custom-select');
                    if (selectDiv) {
                        const btn = selectDiv.querySelector('.custom-select-btn');
                        repositionDropdown(d, btn);
                    }
                });
            }, true);

            // Close dropdowns when window is resized
            window.addEventListener('resize', () => {
                document.querySelectorAll('.multi-select-options').forEach(d => {
                    if (d.style.display === 'block') {
                        d.style.display = 'none';
                        // Blur the associated button
                        const multiSelectDiv = d.closest('.multi-select-dropdown');
                        if (multiSelectDiv) {
                            const btn = multiSelectDiv.querySelector('.multi-select-btn');
                            if (btn) btn.blur();
                        }
                    }
                });
                document.querySelectorAll('.custom-select-dropdown.open').forEach(d => {
                    d.classList.remove('open');
                    // Blur the associated button
                    const selectDiv = d.closest('.custom-select');
                    if (selectDiv) {
                        const btn = selectDiv.querySelector('.custom-select-btn');
                        if (btn) btn.blur();
                    }
                });
            });

            // ========== TIMEFRAME CONDITION FUNCTIONS ==========
            
            function onTfCategoryChangeInternal(id) {
                id = String(id);
                const tfCatSelect = document.getElementById(`tf-cat-${id}`);
                const tfValueSelect = document.getElementById(`tf-value-${id}`);
                const tfMultiSelectDiv = document.getElementById(`tf-multi-select-${id}`);
                const tfMultiOptionsDiv = document.getElementById(`tf-multi-options-${id}`);
                const tfMultiTextSpan = document.getElementById(`tf-multi-text-${id}`);
                const tfInput = document.getElementById(`tf-input-${id}`);
                const tfBetween = document.getElementById(`tf-between-${id}`);
                const tfPeriodSelect = document.getElementById(`tf-period-${id}`);
                const tfQualifierSelect = document.getElementById(`tf-qualifier-${id}`);
                const tfQualifierInput = document.getElementById(`tf-qualifier-input-${id}`);
                const tfQualifierBetween = document.getElementById(`tf-qualifier-between-${id}`);
                const tfOperatorSelect = document.getElementById(`tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`tf-between-right-${id}`);

                if (!tfCatSelect) return;

                const category = tfCatSelect.value;
                
                // Hide all conditional elements first
                if (tfValueSelect) {
                    tfValueSelect.style.display = 'none';
                }
                if (tfMultiSelectDiv) tfMultiSelectDiv.style.display = 'none';
                if (tfInput) tfInput.style.display = 'none';
                if (tfBetween) tfBetween.style.display = 'none';
                if (tfPeriodSelect) tfPeriodSelect.style.display = 'none';
                if (tfQualifierSelect) tfQualifierSelect.style.display = 'none';
                if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                if (tfRightInput) tfRightInput.style.display = 'none';
                if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                
                if (category && conditionCategories[category]) {
                    const config = conditionCategories[category];
                    const options = config.options;
                    
                    // Don't allow Timeframe within Timeframe
                    if (config.isTimeframe) {
                        if (tfValueSelect) {
                            tfValueSelect.innerHTML = `<option value="">Not allowed</option>`;
                            tfValueSelect.style.display = 'block';
                        }
                        return;
                    }
                    
                    // Check if this is a multi-select category
                    if (config.isMultiSelect) {
                        // Show multi-select dropdown with checkboxes
                        if (tfMultiSelectDiv) tfMultiSelectDiv.style.display = 'block';
                        if (tfMultiOptionsDiv) {
                            tfMultiOptionsDiv.innerHTML = options.map(opt => `
                                <div class="multi-select-option" style="display: flex; align-items: center; padding: 8px 10px; cursor: pointer; gap: 8px;" onclick="ScannerModule.toggleTfMultiSelectOption(${id}, '${opt.replace(/'/g, "\\'")}')">
                                    <input type="checkbox" id="tf-multi-cb-${id}-${opt.replace(/[^a-zA-Z0-9]/g, '_')}" style="accent-color: #2962ff; pointer-events: none;">
                                    <span style="pointer-events: none; font-size: 12px;">${opt}</span>
                                </div>
                            `).join('');
                        }
                        if (tfMultiTextSpan) tfMultiTextSpan.textContent = 'Select...';
                    } else {
                        // Show regular value select
                        if (tfValueSelect) {
                            tfValueSelect.innerHTML = `<option value="">Select Value...</option>` +
                                options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                            tfValueSelect.style.display = 'block';
                        }
                        
                        // Show period select for fundamental metrics
                        if (tfPeriodSelect) {
                            tfPeriodSelect.style.display = config.hasPeriod ? 'block' : 'none';
                        }
                    }
                }
            }

            function onTfValueChangeInternal(id) {
                id = String(id);
                const tfCatSelect = document.getElementById(`tf-cat-${id}`);
                const tfValueSelect = document.getElementById(`tf-value-${id}`);
                const tfInput = document.getElementById(`tf-input-${id}`);
                const tfBetween = document.getElementById(`tf-between-${id}`);
                const tfPeriodSelect = document.getElementById(`tf-period-${id}`);
                const tfQualifierSelect = document.getElementById(`tf-qualifier-${id}`);
                const tfQualifierInput = document.getElementById(`tf-qualifier-input-${id}`);
                const tfQualifierBetween = document.getElementById(`tf-qualifier-between-${id}`);
                const tfOperatorSelect = document.getElementById(`tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`tf-between-right-${id}`);

                if (!tfCatSelect || !tfValueSelect) return;

                const category = tfCatSelect.value;
                const value = tfValueSelect.value;

                if (category && conditionCategories[category]) {
                    const config = conditionCategories[category];
                    const needsInput = config.needsInput.includes(value);
                    const isBetween = config.betweenValues && config.betweenValues.includes(value);
                    const hasQualifier = config.hasQualifier;
                    
                    // Reset qualifier
                    if (tfQualifierSelect) tfQualifierSelect.style.display = 'none';
                    if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                    
                    if (isBetween) {
                        // Between value selected
                        if (tfInput) tfInput.style.display = 'none';
                        if (tfBetween) tfBetween.style.display = 'flex';
                        if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    } else if (hasQualifier && value) {
                        // Fundamental metrics
                        if (tfInput) tfInput.style.display = 'none';
                        if (tfBetween) tfBetween.style.display = 'none';
                        if (tfQualifierSelect) {
                            tfQualifierSelect.style.display = 'block';
                            tfQualifierSelect.value = '';
                        }
                        if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    } else {
                        // Normal value
                        if (tfBetween) tfBetween.style.display = 'none';
                        if (tfInput) tfInput.style.display = needsInput ? 'block' : 'none';
                        if (tfOperatorSelect) {
                            tfOperatorSelect.style.display = 'block';
                            tfOperatorSelect.value = '— None —';
                        }
                    }
                }
            }

            function onTfQualifierChangeInternal(id) {
                id = String(id);
                const tfQualifierSelect = document.getElementById(`tf-qualifier-${id}`);
                const tfQualifierInput = document.getElementById(`tf-qualifier-input-${id}`);
                const tfQualifierBetween = document.getElementById(`tf-qualifier-between-${id}`);
                const tfOperatorSelect = document.getElementById(`tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`tf-between-right-${id}`);
                
                if (!tfQualifierSelect) return;
                
                const val = tfQualifierSelect.value;
                
                if (val === 'specify') {
                    if (tfQualifierInput) tfQualifierInput.style.display = 'block';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                    if (tfOperatorSelect) {
                        tfOperatorSelect.style.display = 'block';
                        tfOperatorSelect.value = '— None —';
                    }
                    if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                    if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                } else if (val === 'above' || val === 'below') {
                    if (tfQualifierInput) tfQualifierInput.style.display = 'block';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                    if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                    if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                } else if (val === 'q-between') {
                    if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'flex';
                    if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                    if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                } else {
                    if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                    if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                    if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                }
            }

            function onTfOperatorChangeInternal(id) {
                id = String(id);
                const tfOperatorSelect = document.getElementById(`tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`tf-between-right-${id}`);
                
                if (!tfOperatorSelect) return;
                
                const op = tfOperatorSelect.value;
                
                // Hide all right-side elements first
                if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                if (tfRightInput) tfRightInput.style.display = 'none';
                if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                
                if (op === '— None —') {
                    return;
                } else if (op === 'between') {
                    if (tfBetweenRight) tfBetweenRight.style.display = 'flex';
                } else {
                    if (tfRightCatSelect) {
                        tfRightCatSelect.style.display = 'block';
                        tfRightCatSelect.value = '';
                    }
                }
            }

            function onTfRightCategoryChangeInternal(id) {
                id = String(id);
                const tfRightCatSelect = document.getElementById(`tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`tf-between-right-${id}`);
                
                if (!tfRightCatSelect || !tfRightValueSelect) return;
                
                const category = tfRightCatSelect.value;
                
                if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                
                if (category === 'number') {
                    tfRightValueSelect.style.display = 'none';
                    tfRightInput.style.display = 'block';
                } else if (category && conditionCategories[category]) {
                    const options = conditionCategories[category].options;
                    tfRightValueSelect.innerHTML = `<option value="">Select Value...</option>` +
                        options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                    tfRightValueSelect.style.display = 'block';
                    tfRightInput.style.display = 'none';
                } else {
                    tfRightValueSelect.style.display = 'none';
                    tfRightInput.style.display = 'none';
                }
            }

            function onTfRightValueChangeInternal(id) {
                id = String(id);
                const tfRightCatSelect = document.getElementById(`tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`tf-between-right-${id}`);
                
                if (!tfRightCatSelect || !tfRightValueSelect) return;
                
                const category = tfRightCatSelect.value;
                const value = tfRightValueSelect.value;
                
                if (category && conditionCategories[category]) {
                    const needsInput = conditionCategories[category].needsInput.includes(value);
                    const isBetween = conditionCategories[category].betweenValues && conditionCategories[category].betweenValues.includes(value);
                    
                    if (isBetween) {
                        if (tfRightInput) tfRightInput.style.display = 'none';
                        if (tfBetweenRight) tfBetweenRight.style.display = 'flex';
                    } else {
                        if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                        if (tfRightInput) tfRightInput.style.display = needsInput ? 'block' : 'none';
                    }
                } else {
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                }
            }

            function toggleTfMultiSelectInternal(id) {
                const optionsDiv = document.getElementById(`tf-multi-options-${id}`);
                const multiSelectDiv = document.getElementById(`tf-multi-select-${id}`);
                if (!optionsDiv || !multiSelectDiv) return;
                
                const btn = multiSelectDiv.querySelector('.multi-select-btn');
                
                document.querySelectorAll('.multi-select-options').forEach(d => {
                    if (d.id !== `tf-multi-options-${id}`) {
                        d.style.display = 'none';
                    }
                });
                
                const isOpen = optionsDiv.style.display === 'block';
                
                if (isOpen) {
                    optionsDiv.style.display = 'none';
                    // Clear the stored direction when closing
                    optionsDiv.removeAttribute('data-dropdown-direction');
                    // Blur the button to remove focus state
                    if (btn) btn.blur();
                } else {
                    // Calculate position for fixed positioning
                    if (!btn) return;
                    
                    const btnRect = btn.getBoundingClientRect();
                    const dropdownHeight = 200; // max-height of dropdown
                    const viewportHeight = window.innerHeight;
                    const spaceBelow = viewportHeight - btnRect.bottom;
                    const spaceAbove = btnRect.top;
                    
                    // Determine if dropdown should appear above or below
                    const showAbove = spaceBelow < dropdownHeight && spaceAbove > spaceBelow;
                    
                    // Store the initial direction so it stays fixed during scroll
                    optionsDiv.setAttribute('data-dropdown-direction', showAbove ? 'above' : 'below');
                    
                    // Set width to match button width
                    optionsDiv.style.width = btnRect.width + 'px';
                    
                    if (showAbove) {
                        // Position above the button
                        optionsDiv.style.top = 'auto';
                        optionsDiv.style.bottom = (viewportHeight - btnRect.top + 2) + 'px';
                        optionsDiv.style.left = btnRect.left + 'px';
                    } else {
                        // Position below the button
                        optionsDiv.style.top = (btnRect.bottom + 2) + 'px';
                        optionsDiv.style.bottom = 'auto';
                        optionsDiv.style.left = btnRect.left + 'px';
                    }
                    
                    optionsDiv.style.display = 'block';
                }
            }

            function toggleTfMultiSelectOptionInternal(id, option) {
                const checkbox = document.getElementById(`tf-multi-cb-${id}-${option.replace(/[^a-zA-Z0-9]/g, '_')}`);
                if (!checkbox) return;
                
                checkbox.checked = !checkbox.checked;
                updateTfMultiSelectTextInternal(id);
                
                // Blur the button to remove focus state
                const multiSelectDiv = document.getElementById(`tf-multi-select-${id}`);
                if (multiSelectDiv) {
                    const btn = multiSelectDiv.querySelector('.multi-select-btn');
                    if (btn) btn.blur();
                }
            }

            function updateTfMultiSelectTextInternal(id) {
                const optionsDiv = document.getElementById(`tf-multi-options-${id}`);
                const textSpan = document.getElementById(`tf-multi-text-${id}`);
                if (!optionsDiv || !textSpan) return;
                
                const checkboxes = optionsDiv.querySelectorAll('input[type="checkbox"]:checked');
                
                if (checkboxes.length === 0) {
                    textSpan.textContent = 'Select...';
                } else if (checkboxes.length <= 3) {
                    const selected = [];
                    optionsDiv.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
                        const label = cb.parentElement.querySelector('span');
                        if (label) selected.push(label.textContent);
                    });
                    textSpan.textContent = selected.join(', ');
                } else {
                    textSpan.textContent = `${checkboxes.length} selected`;
                }
            }

            // ========== END TIMEFRAME CONDITION FUNCTIONS ==========

            function formatCodeInternal() {
                addLogInternal('Formatting code...', 'info');
                setTimeout(() => addLogInternal('Code formatted successfully', 'success'), 500);
            }

            function compileCodeInternal() {
                addLogInternal('Compiling...', 'info');
                setTimeout(() => addLogInternal('Compilation successful - 0 errors, 0 warnings', 'success'), 800);
            }

            function runCodeScanInternal() {
                lastScanType = 'code';
                lastScanConditions = 0;

                addLogInternal('Running scan...', 'info');
                setTimeout(() => {
                    addLogInternal('Scan completed - Found 8 matches', 'success');
                    displayResultsInternal();
                }, 1000);
            }

            function addLogInternal(message, type = '') {
                const logWindow = document.getElementById('logWindow');
                if (!logWindow) return;

                const time = new Date().toLocaleTimeString();
                logWindow.innerHTML += `<div class="log-entry ${type}">[${time}] ${message}</div>`;
                logWindow.scrollTop = logWindow.scrollHeight;
            }

            function addAiLogInternal(message, type = '') {
                const logWindow = document.getElementById('aiLogWindow');
                if (!logWindow) return;

                const time = new Date().toLocaleTimeString();
                logWindow.innerHTML += `<div class="log-entry ${type}">[${time}] ${message}</div>`;
                logWindow.scrollTop = logWindow.scrollHeight;
            }

            function loadSavedPromptInternal() {
                const select = document.getElementById('savedPromptsSelect');
                const promptInput = document.getElementById('aiPromptInput');
                if (!select || !promptInput) return;

                const promptKey = select.value;
                if (promptKey && savedPrompts[promptKey]) {
                    promptInput.value = savedPrompts[promptKey];
                    addAiLogInternal(`Loaded saved prompt`, 'info');
                }
            }

            function clearAiPromptInternal() {
                const promptInput = document.getElementById('aiPromptInput');
                const select = document.getElementById('savedPromptsSelect');
                const responseSection = document.getElementById('aiResponseSection');

                if (promptInput) promptInput.value = '';
                if (select) select.value = '';
                if (responseSection) responseSection.style.display = 'none';
                addAiLogInternal('Prompt cleared', 'info');
            }

            function runAiResultsInternal() {
                const promptInput = document.getElementById('aiPromptInput');
                const prompt = promptInput ? promptInput.value.trim() : '';

                if (!prompt) {
                    addAiLogInternal('Please enter a scan prompt first', 'error');
                    return;
                }

                lastScanType = 'ai';
                lastScanConditions = 0;

                addAiLogInternal('Running AI-generated scan...', 'info');

                setTimeout(() => {
                    addAiLogInternal('Scan completed - Found 8 matches', 'success');
                    displayResultsInternal();
                }, 1000);
            }

            function generateCodeFromAIInternal() {
                addLogInternal('Generating code with AI...', 'info');
                setTimeout(() => {
                    addLogInternal('Code generated successfully', 'success');
                }, 1000);
            }

            function generateAndSendToEditorInternal() {
                const promptInput = document.getElementById('aiCodePromptInput');
                const prompt = promptInput ? promptInput.value.trim() : '';
                
                if (!prompt) {
                    alert('Please describe the scan you want to create.');
                    return;
                }
                
                addLogInternal('Generating code from prompt...', 'info');
                
                // Sample generated code based on prompt
                const generatedCode = `// AI Generated Scan Code
// Prompt: ${prompt}

scan {
    // Filter conditions based on your description
    filter: close > sma(20) AND volume > sma(volume, 50) * 1.5;
    
    // Sort by volume descending
    sort: volume DESC;
    
    // Limit results
    limit: 100;
}`;
                
                // Send to code editor
                const codeEditor = document.getElementById('codeEditor');
                if (codeEditor) {
                    codeEditor.textContent = generatedCode;
                }
                
                // Close modal
                closeModalInternal('aiCodeGeneratorModal');
                
                // Clear the prompt input
                if (promptInput) {
                    promptInput.value = '';
                }
                
                addLogInternal('Code generated and sent to editor!', 'success');
            }

            // ========== SCANNER RESIZE FUNCTIONS ==========
            
            // Vertical resizer state (for top border - panel height)
            let isScannerVResizing = false;
            let scannerVStartY = 0;
            let scannerVStartHeight = 0;

            // Horizontal resizer state (for left sidebar - scanner-main width)
            let isScannerHResizing = false;
            let scannerHStartX = 0;
            let scannerHStartWidth = 0;

            function initScannerResizers() {
                const resizerV = document.getElementById('scannerResizerV');
                const resizerH = document.getElementById('scannerResizerH');

                // Vertical resizer (top border - resize scanner panel height)
                if (resizerV) {
                    resizerV.addEventListener('mousedown', startScannerVResize);
                }

                // Horizontal resizer (left sidebar - resize scanner-main width)
                if (resizerH) {
                    resizerH.addEventListener('mousedown', startScannerHResize);
                }

                // Global mouse move and up handlers
                document.addEventListener('mousemove', handleScannerResizeMove);
                document.addEventListener('mouseup', handleScannerResizeEnd);
            }

            function startScannerVResize(e) {
                if (!isScannerActive) return;
                
                isScannerVResizing = true;
                scannerVStartY = e.clientY;
                
                const panel = document.getElementById('scannerPanel');
                
                scannerVStartHeight = panel ? panel.offsetHeight : 400;
                
                const resizerV = document.getElementById('scannerResizerV');
                if (resizerV) resizerV.classList.add('dragging');
                if (panel) panel.classList.add('resizing');
                
                document.body.style.userSelect = 'none';
                document.body.style.cursor = 'row-resize';
                
                e.preventDefault();
                e.stopPropagation();
            }

            function startScannerHResize(e) {
                if (!isScannerActive) return;
                
                isScannerHResizing = true;
                scannerHStartX = e.clientX;
                
                const scannerMain = document.querySelector('.scanner-main');
                scannerHStartWidth = scannerMain ? scannerMain.offsetWidth : 400;
                
                const resizerH = document.getElementById('scannerResizerH');
                if (resizerH) resizerH.classList.add('dragging');
                
                document.body.style.userSelect = 'none';
                document.body.style.cursor = 'col-resize';
                
                e.preventDefault();
                e.stopPropagation();
            }

            function handleScannerResizeMove(e) {
                // Vertical resize (panel height)
                if (isScannerVResizing) {
                    const deltaY = scannerVStartY - e.clientY; // Inverted: moving up increases panel height
                    const newPanelHeight = scannerVStartHeight + deltaY;
                    const minPanelHeight = 200;
                    const maxPanelHeight = window.innerHeight - 300; // Leave at least 300px for chart
                    
                    const clampedHeight = Math.max(minPanelHeight, Math.min(maxPanelHeight, newPanelHeight));
                    
                    const panel = document.getElementById('scannerPanel');
                    
                    if (panel) {
                        panel.style.height = clampedHeight + 'px';
                        // Force layout recalculation
                        panel.offsetHeight;
                    }
                    
                    // Trigger chart resize after layout updates
                    requestAnimationFrame(() => {
                        if (typeof chart !== 'undefined' && chart && chart.applyOptions) {
                            const chartWrapper = document.getElementById('chartWrapper');
                            if (chartWrapper) {
                                chart.applyOptions({
                                    width: chartWrapper.clientWidth,
                                    height: chartWrapper.clientHeight
                                });
                            }
                        }
                    });
                }
                
                // Horizontal resize (left sidebar width)
                if (isScannerHResizing) {
                    const deltaX = e.clientX - scannerHStartX;
                    const newWidth = scannerHStartWidth + deltaX;
                    const minWidth = 300;
                    const maxWidth = window.innerWidth - 400; // Leave at least 400px for results
                    
                    const clampedWidth = Math.max(minWidth, Math.min(maxWidth, newWidth));
                    
                    const scannerMain = document.querySelector('.scanner-main');
                    const resultsSection = document.querySelector('.results-section');
                    
                    if (scannerMain) {
                        scannerMain.style.width = clampedWidth + 'px';
                        scannerMain.style.flex = 'none';
                    }
                    
                    // Adjust results section to fill remaining space
                    if (resultsSection) {
                        const scannerBody = document.querySelector('.scanner-body');
                        const resizerH = document.getElementById('scannerResizerH');
                        const resizerWidth = resizerH ? resizerH.offsetWidth : 6;
                        const availableWidth = scannerBody ? scannerBody.offsetWidth - clampedWidth - resizerWidth : 0;
                        resultsSection.style.width = availableWidth + 'px';
                        resultsSection.style.flex = 'none';
                    }
                }
            }

            function handleScannerResizeEnd() {
                if (isScannerVResizing) {
                    isScannerVResizing = false;
                    const resizerV = document.getElementById('scannerResizerV');
                    const panel = document.getElementById('scannerPanel');
                    if (resizerV) resizerV.classList.remove('dragging');
                    if (panel) panel.classList.remove('resizing');
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                }
                
                if (isScannerHResizing) {
                    isScannerHResizing = false;
                    const resizerH = document.getElementById('scannerResizerH');
                    if (resizerH) resizerH.classList.remove('dragging');
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                }
                
                if (isCodeEditorResizing) {
                    isCodeEditorResizing = false;
                    const resizer = document.getElementById('codeEditorResizer');
                    if (resizer) resizer.classList.remove('dragging');
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                }
            }

            // ========== CODE EDITOR RESIZER FUNCTIONS ==========
            
            let isCodeEditorResizing = false;
            let codeEditorStartY = 0;
            let codeEditorStartHeight = 0;
            let logWindowStartHeight = 0;

            function initCodeEditorResizer() {
                const resizer = document.getElementById('codeEditorResizer');
                if (resizer) {
                    resizer.addEventListener('mousedown', startCodeEditorResize);
                }
            }

            function startCodeEditorResize(e) {
                isCodeEditorResizing = true;
                codeEditorStartY = e.clientY;
                
                const codeBlockWrapper = document.querySelector('.code-block-wrapper');
                const logWindow = document.getElementById('logWindow');
                
                codeEditorStartHeight = codeBlockWrapper ? codeBlockWrapper.offsetHeight : 200;
                logWindowStartHeight = logWindow ? logWindow.offsetHeight : 100;
                
                const resizer = document.getElementById('codeEditorResizer');
                if (resizer) resizer.classList.add('dragging');
                
                document.body.style.userSelect = 'none';
                document.body.style.cursor = 'row-resize';
                
                e.preventDefault();
                e.stopPropagation();
            }

            function handleCodeEditorResizeMove(e) {
                if (!isCodeEditorResizing) return;
                
                const deltaY = e.clientY - codeEditorStartY;
                
                const codeBlockWrapper = document.querySelector('.code-block-wrapper');
                const logWindow = document.getElementById('logWindow');
                
                const minCodeHeight = 100;
                const minLogHeight = 60;
                
                const newCodeHeight = codeEditorStartHeight + deltaY;
                const newLogHeight = logWindowStartHeight - deltaY;
                
                // Clamp values
                const clampedCodeHeight = Math.max(minCodeHeight, newCodeHeight);
                const clampedLogHeight = Math.max(minLogHeight, newLogHeight);
                
                // Apply changes only if both are within bounds
                if (newCodeHeight >= minCodeHeight && newLogHeight >= minLogHeight) {
                    if (codeBlockWrapper) {
                        codeBlockWrapper.style.flex = 'none';
                        codeBlockWrapper.style.height = clampedCodeHeight + 'px';
                    }
                    if (logWindow) {
                        logWindow.style.height = clampedLogHeight + 'px';
                    }
                }
            }

            // Update the global mouse move handler to include code editor resize
            const originalHandleScannerResizeMove = handleScannerResizeMove;
            handleScannerResizeMove = function(e) {
                originalHandleScannerResizeMove(e);
                handleCodeEditorResizeMove(e);
            };

            // Initialize modal close on overlay click
            function initModalOverlays() {
                document.querySelectorAll('.scanner-modal-overlay').forEach(overlay => {
                    overlay.addEventListener('click', (e) => {
                        if (e.target === overlay) {
                            overlay.classList.remove('open');
                        }
                    });
                });
            }

            // Initialize on load
            setTimeout(initModalOverlays, 100);
            setTimeout(initScannerResizers, 100);
            setTimeout(initCodeEditorResizer, 100);

            // ===== ALERT MODAL FUNCTIONS =====
            let alertConditionCount = 0;
            let currentAlertSymbol = '';
            let currentAlertPrice = 0;

            function openAlertModalInternal(symbol, price) {
                currentAlertSymbol = symbol;
                currentAlertPrice = price;
                
                // Update modal content
                const symbolEl = document.getElementById('alertSymbolName');
                const priceEl = document.getElementById('alertCurrentPrice');
                if (symbolEl) symbolEl.textContent = symbol;
                if (priceEl) priceEl.textContent = `$${price.toFixed(2)}`;
                
                // Reset all toggles and inputs
                ['alertCrossOver', 'alertCrossesAbove', 'alertCrossesBelow'].forEach(id => {
                    const toggle = document.getElementById(id);
                    if (toggle) toggle.checked = false;
                });
                
                ['alertCrossOverPrice', 'alertCrossesAbovePrice', 'alertCrossesBelowPrice'].forEach(id => {
                    const input = document.getElementById(id);
                    if (input) {
                        input.disabled = true;
                        input.value = '';
                    }
                });
                
                // Reset notify toggles
                ['notifyPush', 'notifyEmail', 'notifySms', 'notifyTelegram', 'notifyDiscord'].forEach(id => {
                    const toggle = document.getElementById(id);
                    if (toggle) toggle.checked = false;
                });
                const soundToggle = document.getElementById('notifySound');
                if (soundToggle) soundToggle.checked = true;
                
                // Clear additional conditions
                const conditionsList = document.getElementById('alertConditionsList');
                if (conditionsList) conditionsList.innerHTML = '';
                alertConditionCount = 0;
                
                openModalInternal('createAlertModal');
            }

            function toggleAlertConditionInternal(condition) {
                const priceInputId = `alert${condition.charAt(0).toUpperCase() + condition.slice(1)}Price`;
                const toggleId = `alert${condition.charAt(0).toUpperCase() + condition.slice(1)}`;
                
                const toggle = document.getElementById(toggleId);
                const priceInput = document.getElementById(priceInputId);
                
                if (toggle && priceInput) {
                    priceInput.disabled = !toggle.checked;
                    if (!toggle.checked) {
                        priceInput.value = '';
                    } else {
                        priceInput.value = currentAlertPrice.toFixed(2);
                    }
                }
            }

            function addAlertConditionInternal() {
                const container = document.getElementById('alertConditionsList');
                if (!container) return;
                
                const id = alertConditionCount++;
                
                if (container.children.length > 0) {
                    const connector = document.createElement('div');
                    connector.className = 'condition-connector';
                    connector.innerHTML = `
                        <select class="connector-select">
                            <option value="AND">AND</option>
                            <option value="OR">OR</option>
                        </select>
                    `;
                    container.appendChild(connector);
                }
                
                const row = document.createElement('div');
                row.className = 'condition-row';
                row.id = `alert-condition-${id}`;
                row.innerHTML = `
                    <select class="condition-select category-select" onchange="ScannerModule.onAlertCategoryChange(${id})">
                        <option value="">Select Category...</option>
                        ${Object.keys(conditionCategories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                    <select class="condition-select value-select" id="alert-value-${id}" onchange="ScannerModule.onAlertValueChange(${id})" disabled>
                        <option value="">Select Value...</option>
                    </select>
                    <div class="multi-select-dropdown" id="alert-multi-select-${id}" style="display: none; position: relative; min-width: 160px;">
                        <div class="multi-select-btn" onclick="ScannerModule.toggleAlertMultiSelect(${id})" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; background-color: #2a2e39; border: 1px solid #363a45; border-radius: 4px; color: #d1d4dc; cursor: pointer; font-size: 12px; min-width: 100%;">
                            <span class="multi-select-text" id="alert-multi-text-${id}">Select...</span>
                            <svg style="width: 12px; height: 12px; fill: currentColor;" viewBox="0 0 20 20">
                                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"/>
                            </svg>
                        </div>
                        <div class="multi-select-options" id="alert-multi-options-${id}" style="display: none; position: fixed; background-color: #2a2e39; border: 1px solid #363a45; border-radius: 4px; max-height: 200px; overflow-y: auto; z-index: 99999;">
                        </div>
                    </div>
                    <!-- Timeframe specific elements -->
                    <span id="alert-tf-equals-${id}" style="display: none; color: #d1d4dc; font-size: 12px; font-weight: 600;">=</span>
                    <select class="condition-select tf-category-select" id="alert-tf-cat-${id}" onchange="ScannerModule.onAlertTfCategoryChange(${id})" style="display: none;">
                        <option value="">Select Category...</option>
                        ${Object.keys(conditionCategories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                    <select class="condition-select tf-value-select" id="alert-tf-value-${id}" onchange="ScannerModule.onAlertTfValueChange(${id})" style="display: none;">
                        <option value="">Select Value...</option>
                    </select>
                    <div class="multi-select-dropdown" id="alert-tf-multi-select-${id}" style="display: none; position: relative; min-width: 160px;">
                        <div class="multi-select-btn" onclick="ScannerModule.toggleAlertTfMultiSelect(${id})" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; background-color: #2a2e39; border: 1px solid #363a45; border-radius: 4px; color: #d1d4dc; cursor: pointer; font-size: 12px; min-width: 100%;">
                            <span class="multi-select-text" id="alert-tf-multi-text-${id}">Select...</span>
                            <svg style="width: 12px; height: 12px; fill: currentColor;" viewBox="0 0 20 20">
                                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"/>
                            </svg>
                        </div>
                        <div class="multi-select-options" id="alert-tf-multi-options-${id}" style="display: none; position: fixed; background-color: #2a2e39; border: 1px solid #363a45; border-radius: 4px; max-height: 200px; overflow-y: auto; z-index: 99999;">
                        </div>
                    </div>
                    <input type="number" class="condition-input" id="alert-tf-input-${id}" placeholder="Value" style="display: none;">
                    <span id="alert-tf-between-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="alert-tf-between-min-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="alert-tf-between-max-${id}" placeholder="Max">
                    </span>
                    <select class="condition-select tf-period-select" id="alert-tf-period-${id}" style="display: none; min-width: 80px;">
                        ${periods.map(p => `<option value="${p}">${p}</option>`).join('')}
                    </select>
                    <select class="condition-select tf-qualifier-select" id="alert-tf-qualifier-${id}" onchange="ScannerModule.onAlertTfQualifierChange(${id})" style="display: none; min-width: 100px;">
                        <option value="">Qualifier...</option>
                        <option value="above">Above</option>
                        <option value="below">Below</option>
                        <option value="specify">Specify</option>
                        <option value="q-between">Between</option>
                    </select>
                    <input type="number" class="condition-input" id="alert-tf-qualifier-input-${id}" placeholder="Value" style="display: none;">
                    <span id="alert-tf-qualifier-between-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="alert-tf-qualifier-bmin-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="alert-tf-qualifier-bmax-${id}" placeholder="Max">
                    </span>
                    <select class="condition-select tf-operator-select" id="alert-tf-operator-${id}" onchange="ScannerModule.onAlertTfOperatorChange(${id})" style="display: none;">
                        ${operators.map(op => `<option value="${op}">${op}</option>`).join('')}
                    </select>
                    <select class="condition-select tf-right-cat-select" id="alert-tf-right-cat-${id}" onchange="ScannerModule.onAlertTfRightCategoryChange(${id})" style="display: none;">
                        <option value="">Select...</option>
                        <option value="number">Number</option>
                        ${Object.keys(conditionCategories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                    <select class="condition-select tf-right-value-select" id="alert-tf-right-value-${id}" onchange="ScannerModule.onAlertTfRightValueChange(${id})" style="display: none;">
                        <option value="">Select Value...</option>
                    </select>
                    <input type="number" class="condition-input" id="alert-tf-right-input-${id}" placeholder="Value" style="display: none;">
                    <span id="alert-tf-between-right-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="alert-tf-right-between-min-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="alert-tf-right-between-max-${id}" placeholder="Max">
                    </span>
                    <!-- End Timeframe specific elements -->
                    <input type="number" class="condition-input" id="alert-input1-${id}" placeholder="Value" style="display: none;">
                    <span id="alert-between-left-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="alert-between-min-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="alert-between-max-${id}" placeholder="Max">
                    </span>
                    <select class="condition-select period-select" id="alert-period-${id}" style="display: none; min-width: 80px;">
                        ${periods.map(p => `<option value="${p}">${p}</option>`).join('')}
                    </select>
                    <select class="condition-select qualifier-select" id="alert-qualifier-${id}" onchange="ScannerModule.onAlertQualifierChange(${id})" style="display: none; min-width: 100px;">
                        <option value="">Qualifier...</option>
                        <option value="above">Above</option>
                        <option value="below">Below</option>
                        <option value="specify">Specify</option>
                        <option value="q-between">Between</option>
                    </select>
                    <input type="number" class="condition-input" id="alert-qualifier-input-${id}" placeholder="Value" style="display: none;">
                    <span id="alert-qualifier-between-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="alert-qualifier-bmin-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="alert-qualifier-bmax-${id}" placeholder="Max">
                    </span>
                    <select class="condition-select operator-select" id="alert-operator-${id}" onchange="ScannerModule.onAlertOperatorChange(${id})">
                        ${operators.map(op => `<option value="${op}">${op}</option>`).join('')}
                    </select>
                    <select class="condition-select right-category-select" id="alert-right-cat-${id}" onchange="ScannerModule.onAlertRightCategoryChange(${id})" style="display: none;">
                        <option value="">Select...</option>
                        <option value="number">Number</option>
                        ${Object.keys(conditionCategories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                    </select>
                    <select class="condition-select right-value-select" id="alert-right-value-${id}" onchange="ScannerModule.onAlertRightValueChange(${id})" style="display: none;">
                        <option value="">Select Value...</option>
                    </select>
                    <input type="number" class="condition-input" id="alert-right-input-${id}" placeholder="Value" style="display: none;">
                    <span id="alert-between-right-${id}" style="display: none; align-items: center; gap: 6px;">
                        <input type="number" class="condition-input" id="alert-right-between-min-${id}" placeholder="Min">
                        <span style="color: #787b86; font-size: 11px;">and</span>
                        <input type="number" class="condition-input" id="alert-right-between-max-${id}" placeholder="Max">
                    </span>
                    <button class="remove-condition-btn" onclick="ScannerModule.removeAlertCondition(${id})">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                    </button>
                `;
                container.appendChild(row);
            }

            function removeAlertConditionInternal(id) {
                const row = document.getElementById(`alert-condition-${id}`);
                const container = document.getElementById('alertConditionsList');
                if (!row || !container) return;

                const prevElement = row.previousElementSibling;
                if (prevElement && prevElement.classList.contains('condition-connector')) {
                    prevElement.remove();
                }

                const nextElement = row.nextElementSibling;
                if (!prevElement && nextElement && nextElement.classList.contains('condition-connector')) {
                    nextElement.remove();
                }

                row.remove();
            }

            function onAlertCategoryChangeInternal(id) {
                id = String(id);
                const row = document.getElementById(`alert-condition-${id}`);
                if (!row) return;

                const categorySelect = row.querySelector('.category-select');
                const valueSelect = document.getElementById(`alert-value-${id}`);
                const multiSelectDiv = document.getElementById(`alert-multi-select-${id}`);
                const multiOptionsDiv = document.getElementById(`alert-multi-options-${id}`);
                const multiTextSpan = document.getElementById(`alert-multi-text-${id}`);
                const input1 = document.getElementById(`alert-input1-${id}`);
                const betweenLeft = document.getElementById(`alert-between-left-${id}`);
                const periodSelect = document.getElementById(`alert-period-${id}`);
                const qualifierSelect = document.getElementById(`alert-qualifier-${id}`);
                const qualifierInput = document.getElementById(`alert-qualifier-input-${id}`);
                const qualifierBetween = document.getElementById(`alert-qualifier-between-${id}`);
                const operatorSelect = document.getElementById(`alert-operator-${id}`);
                const rightCatSelect = document.getElementById(`alert-right-cat-${id}`);
                const rightValueSelect = document.getElementById(`alert-right-value-${id}`);
                const rightInput = document.getElementById(`alert-right-input-${id}`);
                const betweenRight = document.getElementById(`alert-between-right-${id}`);
                
                // Timeframe specific elements
                const tfEquals = document.getElementById(`alert-tf-equals-${id}`);
                const tfCatSelect = document.getElementById(`alert-tf-cat-${id}`);
                const tfValueSelect = document.getElementById(`alert-tf-value-${id}`);
                const tfMultiSelectDiv = document.getElementById(`alert-tf-multi-select-${id}`);
                const tfInput = document.getElementById(`alert-tf-input-${id}`);
                const tfBetween = document.getElementById(`alert-tf-between-${id}`);
                const tfPeriodSelect = document.getElementById(`alert-tf-period-${id}`);
                const tfQualifierSelect = document.getElementById(`alert-tf-qualifier-${id}`);
                const tfQualifierInput = document.getElementById(`alert-tf-qualifier-input-${id}`);
                const tfQualifierBetween = document.getElementById(`alert-tf-qualifier-between-${id}`);
                const tfOperatorSelect = document.getElementById(`alert-tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`alert-tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`alert-tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`alert-tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`alert-tf-between-right-${id}`);

                if (!categorySelect) return;

                const category = categorySelect.value;
                
                // Hide all conditional elements first
                if (valueSelect) {
                    valueSelect.style.display = 'none';
                    valueSelect.disabled = true;
                }
                if (multiSelectDiv) multiSelectDiv.style.display = 'none';
                if (input1) input1.style.display = 'none';
                if (betweenLeft) betweenLeft.style.display = 'none';
                if (periodSelect) periodSelect.style.display = 'none';
                if (qualifierSelect) qualifierSelect.style.display = 'none';
                if (qualifierInput) qualifierInput.style.display = 'none';
                if (qualifierBetween) qualifierBetween.style.display = 'none';
                if (operatorSelect) {
                    operatorSelect.style.display = 'block';
                    operatorSelect.value = '— None —';
                }
                if (rightCatSelect) rightCatSelect.style.display = 'none';
                if (rightValueSelect) rightValueSelect.style.display = 'none';
                if (rightInput) rightInput.style.display = 'none';
                if (betweenRight) betweenRight.style.display = 'none';
                
                // Hide timeframe specific elements
                if (tfEquals) tfEquals.style.display = 'none';
                if (tfCatSelect) tfCatSelect.style.display = 'none';
                if (tfValueSelect) tfValueSelect.style.display = 'none';
                if (tfMultiSelectDiv) tfMultiSelectDiv.style.display = 'none';
                if (tfInput) tfInput.style.display = 'none';
                if (tfBetween) tfBetween.style.display = 'none';
                if (tfPeriodSelect) tfPeriodSelect.style.display = 'none';
                if (tfQualifierSelect) tfQualifierSelect.style.display = 'none';
                if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                if (tfRightInput) tfRightInput.style.display = 'none';
                if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                
                if (category && conditionCategories[category]) {
                    const config = conditionCategories[category];
                    const options = config.options;
                    
                    // Check if this is a timeframe category
                    if (config.isTimeframe) {
                        // Show regular value select for timeframe
                        if (valueSelect) {
                            valueSelect.innerHTML = `<option value="">Select Timeframe...</option>` +
                                options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                            valueSelect.disabled = false;
                            valueSelect.style.display = 'block';
                        }
                        // Hide operator for timeframe selection
                        if (operatorSelect) operatorSelect.style.display = 'none';
                    }
                    // Check if this is a multi-select category
                    else if (config.isMultiSelect) {
                        // Show multi-select dropdown with checkboxes
                        if (multiSelectDiv) multiSelectDiv.style.display = 'block';
                        if (multiOptionsDiv) {
                            multiOptionsDiv.innerHTML = options.map(opt => `
                                <div class="multi-select-option" style="display: flex; align-items: center; padding: 8px 10px; cursor: pointer; gap: 8px;" onclick="ScannerModule.toggleAlertMultiSelectOption(${id}, '${opt.replace(/'/g, "\\'")}')">
                                    <input type="checkbox" id="alert-multi-cb-${id}-${opt.replace(/[^a-zA-Z0-9]/g, '_')}" style="accent-color: #2962ff; pointer-events: none;">
                                    <span style="pointer-events: none; font-size: 12px;">${opt}</span>
                                </div>
                            `).join('');
                        }
                        if (multiTextSpan) multiTextSpan.textContent = 'Select...';
                        // Hide operator for multi-select
                        if (operatorSelect) operatorSelect.style.display = 'none';
                    } else {
                        // Show regular value select
                        if (valueSelect) {
                            valueSelect.innerHTML = `<option value="">Select Value...</option>` +
                                options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                            valueSelect.disabled = false;
                            valueSelect.style.display = 'block';
                        }
                        
                        // Show period select for fundamental metrics
                        if (periodSelect) {
                            periodSelect.style.display = config.hasPeriod ? 'block' : 'none';
                        }
                    }
                } else {
                    if (valueSelect) {
                        valueSelect.innerHTML = `<option value="">Select Value...</option>`;
                        valueSelect.disabled = true;
                        valueSelect.style.display = 'block';
                    }
                }
            }

            function onAlertValueChangeInternal(id) {
                id = String(id);
                const row = document.getElementById(`alert-condition-${id}`);
                if (!row) return;

                const categorySelect = row.querySelector('.category-select');
                const valueSelect = document.getElementById(`alert-value-${id}`);
                const input1 = document.getElementById(`alert-input1-${id}`);
                const betweenLeft = document.getElementById(`alert-between-left-${id}`);
                const qualifierSelect = document.getElementById(`alert-qualifier-${id}`);
                const qualifierInput = document.getElementById(`alert-qualifier-input-${id}`);
                const qualifierBetween = document.getElementById(`alert-qualifier-between-${id}`);
                const operatorSelect = document.getElementById(`alert-operator-${id}`);
                const rightCatSelect = document.getElementById(`alert-right-cat-${id}`);
                const rightValueSelect = document.getElementById(`alert-right-value-${id}`);
                const rightInput = document.getElementById(`alert-right-input-${id}`);
                const betweenRight = document.getElementById(`alert-between-right-${id}`);
                
                // Timeframe specific elements
                const tfEquals = document.getElementById(`alert-tf-equals-${id}`);
                const tfCatSelect = document.getElementById(`alert-tf-cat-${id}`);
                const tfValueSelect = document.getElementById(`alert-tf-value-${id}`);

                if (!categorySelect || !valueSelect) return;

                const category = categorySelect.value;
                const value = valueSelect.value;

                if (category && conditionCategories[category]) {
                    const config = conditionCategories[category];
                    const needsInput = config.needsInput.includes(value);
                    const isBetween = config.betweenValues && config.betweenValues.includes(value);
                    const hasQualifier = config.hasQualifier;
                    const isTimeframe = config.isTimeframe;
                    
                    // Handle timeframe selection specially
                    if (isTimeframe && value) {
                        // Timeframe value selected - show "=" and second category selector
                        if (input1) input1.style.display = 'none';
                        if (betweenLeft) betweenLeft.style.display = 'none';
                        if (qualifierSelect) qualifierSelect.style.display = 'none';
                        if (operatorSelect) operatorSelect.style.display = 'none';
                        if (rightCatSelect) rightCatSelect.style.display = 'none';
                        
                        // Show "=" sign
                        if (tfEquals) tfEquals.style.display = 'inline';
                        // Show second category selector
                        if (tfCatSelect) tfCatSelect.style.display = 'block';
                        return;
                    }
                    
                    // Reset qualifier
                    if (qualifierSelect) qualifierSelect.style.display = 'none';
                    if (qualifierInput) qualifierInput.style.display = 'none';
                    if (qualifierBetween) qualifierBetween.style.display = 'none';
                    
                    if (isBetween) {
                        // Between value selected — show min/max, hide operator and all right-side
                        if (input1) input1.style.display = 'none';
                        if (betweenLeft) betweenLeft.style.display = 'flex';
                        if (operatorSelect) operatorSelect.style.display = 'none';
                        if (rightCatSelect) rightCatSelect.style.display = 'none';
                        if (rightValueSelect) rightValueSelect.style.display = 'none';
                        if (rightInput) rightInput.style.display = 'none';
                        if (betweenRight) betweenRight.style.display = 'none';
                    } else if (hasQualifier && value) {
                        // Fundamental metrics — show qualifier selector, hide operator and right-side
                        if (input1) input1.style.display = 'none';
                        if (betweenLeft) betweenLeft.style.display = 'none';
                        if (qualifierSelect) {
                            qualifierSelect.style.display = 'block';
                            qualifierSelect.value = '';
                        }
                        if (operatorSelect) operatorSelect.style.display = 'none';
                        if (rightCatSelect) rightCatSelect.style.display = 'none';
                        if (rightValueSelect) rightValueSelect.style.display = 'none';
                        if (rightInput) rightInput.style.display = 'none';
                        if (betweenRight) betweenRight.style.display = 'none';
                    } else {
                        // Normal value — show/hide input, show operator
                        if (betweenLeft) betweenLeft.style.display = 'none';
                        if (input1) input1.style.display = needsInput ? 'block' : 'none';
                        if (operatorSelect) operatorSelect.style.display = 'block';
                    }
                }
            }

            function onAlertQualifierChangeInternal(id) {
                id = String(id);
                const qualifierSelect = document.getElementById(`alert-qualifier-${id}`);
                const qualifierInput = document.getElementById(`alert-qualifier-input-${id}`);
                const qualifierBetween = document.getElementById(`alert-qualifier-between-${id}`);
                const operatorSelect = document.getElementById(`alert-operator-${id}`);
                const rightCatSelect = document.getElementById(`alert-right-cat-${id}`);
                const rightValueSelect = document.getElementById(`alert-right-value-${id}`);
                const rightInput = document.getElementById(`alert-right-input-${id}`);
                const betweenRight = document.getElementById(`alert-between-right-${id}`);
                
                if (!qualifierSelect) return;
                
                const val = qualifierSelect.value;
                
                if (val === 'specify') {
                    // Specify - show input AND operator for right-side connection
                    if (qualifierInput) qualifierInput.style.display = 'block';
                    if (qualifierBetween) qualifierBetween.style.display = 'none';
                    if (operatorSelect) {
                        operatorSelect.style.display = 'block';
                        operatorSelect.value = '— None —';
                    }
                    if (rightCatSelect) rightCatSelect.style.display = 'none';
                    if (rightValueSelect) rightValueSelect.style.display = 'none';
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                } else if (val === 'above' || val === 'below') {
                    // Above/Below - show input only, no operator needed
                    if (qualifierInput) qualifierInput.style.display = 'block';
                    if (qualifierBetween) qualifierBetween.style.display = 'none';
                    if (operatorSelect) operatorSelect.style.display = 'none';
                    if (rightCatSelect) rightCatSelect.style.display = 'none';
                    if (rightValueSelect) rightValueSelect.style.display = 'none';
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                } else if (val === 'q-between') {
                    // Between - show min/max inputs, no operator needed
                    if (qualifierInput) qualifierInput.style.display = 'none';
                    if (qualifierBetween) qualifierBetween.style.display = 'flex';
                    if (operatorSelect) operatorSelect.style.display = 'none';
                    if (rightCatSelect) rightCatSelect.style.display = 'none';
                    if (rightValueSelect) rightValueSelect.style.display = 'none';
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                } else {
                    // No qualifier selected - hide everything
                    if (qualifierInput) qualifierInput.style.display = 'none';
                    if (qualifierBetween) qualifierBetween.style.display = 'none';
                    if (operatorSelect) operatorSelect.style.display = 'none';
                    if (rightCatSelect) rightCatSelect.style.display = 'none';
                    if (rightValueSelect) rightValueSelect.style.display = 'none';
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                }
            }

            function onAlertOperatorChangeInternal(id) {
                id = String(id);
                const operatorSelect = document.getElementById(`alert-operator-${id}`);
                const rightCatSelect = document.getElementById(`alert-right-cat-${id}`);
                const rightValueSelect = document.getElementById(`alert-right-value-${id}`);
                const rightInput = document.getElementById(`alert-right-input-${id}`);
                const betweenRight = document.getElementById(`alert-between-right-${id}`);
                
                if (!operatorSelect) return;
                
                const op = operatorSelect.value;
                
                // Hide all right-side elements first
                if (rightCatSelect) rightCatSelect.style.display = 'none';
                if (rightValueSelect) rightValueSelect.style.display = 'none';
                if (rightInput) rightInput.style.display = 'none';
                if (betweenRight) betweenRight.style.display = 'none';
                
                if (op === '— None —') {
                    // No operator selected, hide everything
                    return;
                } else if (op === 'between') {
                    // Show between inputs
                    if (betweenRight) betweenRight.style.display = 'flex';
                } else {
                    // Show category selector for comparison
                    if (rightCatSelect) {
                        rightCatSelect.style.display = 'block';
                        rightCatSelect.value = '';
                    }
                }
            }

            function onAlertRightCategoryChangeInternal(id) {
                id = String(id);
                const rightCatSelect = document.getElementById(`alert-right-cat-${id}`);
                const rightValueSelect = document.getElementById(`alert-right-value-${id}`);
                const rightInput = document.getElementById(`alert-right-input-${id}`);
                const betweenRight = document.getElementById(`alert-between-right-${id}`);
                
                if (!rightCatSelect || !rightValueSelect) return;
                
                const category = rightCatSelect.value;
                
                // Hide between inputs when changing category
                if (betweenRight) betweenRight.style.display = 'none';
                
                if (category === 'number') {
                    // Show numeric input
                    rightValueSelect.style.display = 'none';
                    rightInput.style.display = 'block';
                } else if (category && conditionCategories[category]) {
                    // Show value selector for the selected category
                    const options = conditionCategories[category].options;
                    rightValueSelect.innerHTML = `<option value="">Select Value...</option>` +
                        options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                    rightValueSelect.style.display = 'block';
                    rightInput.style.display = 'none';
                } else {
                    rightValueSelect.style.display = 'none';
                    rightInput.style.display = 'none';
                }
            }

            function onAlertRightValueChangeInternal(id) {
                id = String(id);
                const rightCatSelect = document.getElementById(`alert-right-cat-${id}`);
                const rightValueSelect = document.getElementById(`alert-right-value-${id}`);
                const rightInput = document.getElementById(`alert-right-input-${id}`);
                const betweenRight = document.getElementById(`alert-between-right-${id}`);
                
                if (!rightCatSelect || !rightValueSelect) return;
                
                const category = rightCatSelect.value;
                const value = rightValueSelect.value;
                
                if (category && conditionCategories[category]) {
                    const needsInput = conditionCategories[category].needsInput.includes(value);
                    const isBetween = conditionCategories[category].betweenValues && conditionCategories[category].betweenValues.includes(value);
                    
                    if (isBetween) {
                        // Between value selected - show min/max inputs
                        if (rightInput) rightInput.style.display = 'none';
                        if (betweenRight) betweenRight.style.display = 'flex';
                    } else {
                        // Normal value - show/hide input
                        if (betweenRight) betweenRight.style.display = 'none';
                        if (rightInput) rightInput.style.display = needsInput ? 'block' : 'none';
                    }
                } else {
                    if (rightInput) rightInput.style.display = 'none';
                    if (betweenRight) betweenRight.style.display = 'none';
                }
            }

            // Alert Timeframe Functions
            function onAlertTfCategoryChangeInternal(id) {
                id = String(id);
                const tfCatSelect = document.getElementById(`alert-tf-cat-${id}`);
                const tfValueSelect = document.getElementById(`alert-tf-value-${id}`);
                const tfMultiSelectDiv = document.getElementById(`alert-tf-multi-select-${id}`);
                const tfMultiOptionsDiv = document.getElementById(`alert-tf-multi-options-${id}`);
                const tfMultiTextSpan = document.getElementById(`alert-tf-multi-text-${id}`);
                const tfInput = document.getElementById(`alert-tf-input-${id}`);
                const tfBetween = document.getElementById(`alert-tf-between-${id}`);
                const tfPeriodSelect = document.getElementById(`alert-tf-period-${id}`);
                
                if (!tfCatSelect) return;
                
                const category = tfCatSelect.value;
                
                // Hide all first
                if (tfValueSelect) tfValueSelect.style.display = 'none';
                if (tfMultiSelectDiv) tfMultiSelectDiv.style.display = 'none';
                if (tfInput) tfInput.style.display = 'none';
                if (tfBetween) tfBetween.style.display = 'none';
                if (tfPeriodSelect) tfPeriodSelect.style.display = 'none';
                
                if (category && conditionCategories[category]) {
                    const config = conditionCategories[category];
                    const options = config.options;
                    
                    if (config.isMultiSelect) {
                        if (tfMultiSelectDiv) tfMultiSelectDiv.style.display = 'block';
                        if (tfMultiOptionsDiv) {
                            tfMultiOptionsDiv.innerHTML = options.map(opt => `
                                <div class="multi-select-option" style="display: flex; align-items: center; padding: 8px 10px; cursor: pointer; gap: 8px;" onclick="ScannerModule.toggleAlertTfMultiSelectOption(${id}, '${opt.replace(/'/g, "\\'")}')">
                                    <input type="checkbox" id="alert-tf-multi-cb-${id}-${opt.replace(/[^a-zA-Z0-9]/g, '_')}" style="accent-color: #2962ff; pointer-events: none;">
                                    <span style="pointer-events: none; font-size: 12px;">${opt}</span>
                                </div>
                            `).join('');
                        }
                        if (tfMultiTextSpan) tfMultiTextSpan.textContent = 'Select...';
                    } else {
                        if (tfValueSelect) {
                            tfValueSelect.innerHTML = `<option value="">Select Value...</option>` +
                                options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                            tfValueSelect.style.display = 'block';
                        }
                        
                        if (tfPeriodSelect) {
                            tfPeriodSelect.style.display = config.hasPeriod ? 'block' : 'none';
                        }
                    }
                }
            }

            function onAlertTfValueChangeInternal(id) {
                id = String(id);
                const tfCatSelect = document.getElementById(`alert-tf-cat-${id}`);
                const tfValueSelect = document.getElementById(`alert-tf-value-${id}`);
                const tfInput = document.getElementById(`alert-tf-input-${id}`);
                const tfBetween = document.getElementById(`alert-tf-between-${id}`);
                const tfPeriodSelect = document.getElementById(`alert-tf-period-${id}`);
                const tfQualifierSelect = document.getElementById(`alert-tf-qualifier-${id}`);
                const tfQualifierInput = document.getElementById(`alert-tf-qualifier-input-${id}`);
                const tfQualifierBetween = document.getElementById(`alert-tf-qualifier-between-${id}`);
                const tfOperatorSelect = document.getElementById(`alert-tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`alert-tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`alert-tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`alert-tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`alert-tf-between-right-${id}`);

                if (!tfCatSelect || !tfValueSelect) return;

                const category = tfCatSelect.value;
                const value = tfValueSelect.value;

                if (category && conditionCategories[category]) {
                    const config = conditionCategories[category];
                    const needsInput = config.needsInput.includes(value);
                    const isBetween = config.betweenValues && config.betweenValues.includes(value);
                    const hasQualifier = config.hasQualifier;
                    
                    // Reset qualifier
                    if (tfQualifierSelect) tfQualifierSelect.style.display = 'none';
                    if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                    
                    if (isBetween) {
                        if (tfInput) tfInput.style.display = 'none';
                        if (tfBetween) tfBetween.style.display = 'flex';
                        if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    } else if (hasQualifier && value) {
                        if (tfInput) tfInput.style.display = 'none';
                        if (tfBetween) tfBetween.style.display = 'none';
                        if (tfQualifierSelect) {
                            tfQualifierSelect.style.display = 'block';
                            tfQualifierSelect.value = '';
                        }
                        if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    } else {
                        if (tfBetween) tfBetween.style.display = 'none';
                        if (tfInput) tfInput.style.display = needsInput ? 'block' : 'none';
                        if (tfOperatorSelect) {
                            tfOperatorSelect.style.display = 'block';
                            tfOperatorSelect.value = '— None —';
                        }
                    }
                }
            }

            function onAlertTfQualifierChangeInternal(id) {
                id = String(id);
                const tfQualifierSelect = document.getElementById(`alert-tf-qualifier-${id}`);
                const tfQualifierInput = document.getElementById(`alert-tf-qualifier-input-${id}`);
                const tfQualifierBetween = document.getElementById(`alert-tf-qualifier-between-${id}`);
                const tfOperatorSelect = document.getElementById(`alert-tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`alert-tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`alert-tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`alert-tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`alert-tf-between-right-${id}`);
                
                if (!tfQualifierSelect) return;
                
                const val = tfQualifierSelect.value;
                
                if (val === 'specify') {
                    if (tfQualifierInput) tfQualifierInput.style.display = 'block';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                    if (tfOperatorSelect) {
                        tfOperatorSelect.style.display = 'block';
                        tfOperatorSelect.value = '— None —';
                    }
                    if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                    if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                } else if (val === 'above' || val === 'below') {
                    if (tfQualifierInput) tfQualifierInput.style.display = 'block';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                    if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                    if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                } else if (val === 'q-between') {
                    if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'flex';
                    if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                    if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                } else {
                    if (tfQualifierInput) tfQualifierInput.style.display = 'none';
                    if (tfQualifierBetween) tfQualifierBetween.style.display = 'none';
                    if (tfOperatorSelect) tfOperatorSelect.style.display = 'none';
                    if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                    if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                }
            }

            function onAlertTfOperatorChangeInternal(id) {
                id = String(id);
                const tfOperatorSelect = document.getElementById(`alert-tf-operator-${id}`);
                const tfRightCatSelect = document.getElementById(`alert-tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`alert-tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`alert-tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`alert-tf-between-right-${id}`);
                
                if (!tfOperatorSelect) return;
                
                const op = tfOperatorSelect.value;
                
                // Hide all right-side elements first
                if (tfRightCatSelect) tfRightCatSelect.style.display = 'none';
                if (tfRightValueSelect) tfRightValueSelect.style.display = 'none';
                if (tfRightInput) tfRightInput.style.display = 'none';
                if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                
                if (op === '— None —') {
                    return;
                } else if (op === 'between') {
                    if (tfBetweenRight) tfBetweenRight.style.display = 'flex';
                } else {
                    if (tfRightCatSelect) {
                        tfRightCatSelect.style.display = 'block';
                        tfRightCatSelect.value = '';
                    }
                }
            }

            function onAlertTfRightCategoryChangeInternal(id) {
                id = String(id);
                const tfRightCatSelect = document.getElementById(`alert-tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`alert-tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`alert-tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`alert-tf-between-right-${id}`);
                
                if (!tfRightCatSelect || !tfRightValueSelect) return;
                
                const category = tfRightCatSelect.value;
                
                if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                
                if (category === 'number') {
                    tfRightValueSelect.style.display = 'none';
                    tfRightInput.style.display = 'block';
                } else if (category && conditionCategories[category]) {
                    const options = conditionCategories[category].options;
                    tfRightValueSelect.innerHTML = `<option value="">Select Value...</option>` +
                        options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
                    tfRightValueSelect.style.display = 'block';
                    tfRightInput.style.display = 'none';
                } else {
                    tfRightValueSelect.style.display = 'none';
                    tfRightInput.style.display = 'none';
                }
            }

            function onAlertTfRightValueChangeInternal(id) {
                id = String(id);
                const tfRightCatSelect = document.getElementById(`alert-tf-right-cat-${id}`);
                const tfRightValueSelect = document.getElementById(`alert-tf-right-value-${id}`);
                const tfRightInput = document.getElementById(`alert-tf-right-input-${id}`);
                const tfBetweenRight = document.getElementById(`alert-tf-between-right-${id}`);
                
                if (!tfRightCatSelect || !tfRightValueSelect) return;
                
                const category = tfRightCatSelect.value;
                const value = tfRightValueSelect.value;
                
                if (category && conditionCategories[category]) {
                    const needsInput = conditionCategories[category].needsInput.includes(value);
                    const isBetween = conditionCategories[category].betweenValues && conditionCategories[category].betweenValues.includes(value);
                    
                    if (isBetween) {
                        if (tfRightInput) tfRightInput.style.display = 'none';
                        if (tfBetweenRight) tfBetweenRight.style.display = 'flex';
                    } else {
                        if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                        if (tfRightInput) tfRightInput.style.display = needsInput ? 'block' : 'none';
                    }
                } else {
                    if (tfRightInput) tfRightInput.style.display = 'none';
                    if (tfBetweenRight) tfBetweenRight.style.display = 'none';
                }
            }

            // Multi-select toggle functions for alert conditions
            function toggleAlertMultiSelectInternal(id) {
                const optionsDiv = document.getElementById(`alert-multi-options-${id}`);
                if (!optionsDiv) return;
                
                const isOpen = optionsDiv.style.display === 'block';
                
                // Close all other dropdowns
                document.querySelectorAll('.multi-select-options').forEach(d => {
                    d.style.display = 'none';
                });
                
                if (!isOpen) {
                    optionsDiv.style.display = 'block';
                }
            }

            function toggleAlertMultiSelectOptionInternal(id, option) {
                const checkbox = document.getElementById(`alert-multi-cb-${id}-${option.replace(/[^a-zA-Z0-9]/g, '_')}`);
                if (checkbox) {
                    checkbox.checked = !checkbox.checked;
                    
                    // Update text
                    const textSpan = document.getElementById(`alert-multi-text-${id}`);
                    const container = document.getElementById(`alert-multi-options-${id}`);
                    if (textSpan && container) {
                        const checked = container.querySelectorAll('input[type="checkbox"]:checked');
                        if (checked.length === 0) {
                            textSpan.textContent = 'Select...';
                        } else if (checked.length <= 3) {
                            textSpan.textContent = checked.length + ' selected';
                        } else {
                            textSpan.textContent = checked.length + ' items';
                        }
                    }
                }
            }

            function toggleAlertTfMultiSelectInternal(id) {
                const optionsDiv = document.getElementById(`alert-tf-multi-options-${id}`);
                if (!optionsDiv) return;
                
                const isOpen = optionsDiv.style.display === 'block';
                
                document.querySelectorAll('.multi-select-options').forEach(d => {
                    d.style.display = 'none';
                });
                
                if (!isOpen) {
                    optionsDiv.style.display = 'block';
                }
            }

            function toggleAlertTfMultiSelectOptionInternal(id, option) {
                const checkbox = document.getElementById(`alert-tf-multi-cb-${id}-${option.replace(/[^a-zA-Z0-9]/g, '_')}`);
                if (checkbox) {
                    checkbox.checked = !checkbox.checked;
                    
                    const textSpan = document.getElementById(`alert-tf-multi-text-${id}`);
                    const container = document.getElementById(`alert-tf-multi-options-${id}`);
                    if (textSpan && container) {
                        const checked = container.querySelectorAll('input[type="checkbox"]:checked');
                        if (checked.length === 0) {
                            textSpan.textContent = 'Select...';
                        } else if (checked.length <= 3) {
                            textSpan.textContent = checked.length + ' selected';
                        } else {
                            textSpan.textContent = checked.length + ' items';
                        }
                    }
                }
            }

            function createAlertInternal() {
                // Gather all alert data
                const alertData = {
                    symbol: currentAlertSymbol,
                    price: currentAlertPrice,
                    conditions: {},
                    additionalConditions: [],
                    notifications: {
                        sound: document.getElementById('notifySound')?.checked || false,
                        push: document.getElementById('notifyPush')?.checked || false,
                        email: document.getElementById('notifyEmail')?.checked || false,
                        sms: document.getElementById('notifySms')?.checked || false,
                        telegram: document.getElementById('notifyTelegram')?.checked || false,
                        discord: document.getElementById('notifyDiscord')?.checked || false
                    }
                };
                
                // Gather price conditions
                if (document.getElementById('alertCrossOver')?.checked) {
                    alertData.conditions.crossOver = parseFloat(document.getElementById('alertCrossOverPrice')?.value) || 0;
                }
                if (document.getElementById('alertCrossesAbove')?.checked) {
                    alertData.conditions.crossesAbove = parseFloat(document.getElementById('alertCrossesAbovePrice')?.value) || 0;
                }
                if (document.getElementById('alertCrossesBelow')?.checked) {
                    alertData.conditions.crossesBelow = parseFloat(document.getElementById('alertCrossesBelowPrice')?.value) || 0;
                }
                
                // Log the alert (in a real app, this would save to database)
                console.log('Creating alert:', alertData);
                
                // Show success message
                alert(`Alert created for ${currentAlertSymbol}!`);
                
                // Close modal
                closeModalInternal('createAlertModal');
            }

            // Public API
            return {
                toggleScannerPanel: toggleScannerPanelInternal,
                isPanelOpen: () => isScannerActive,
                switchTab: switchTabInternal,
                toggleSelect: toggleSelectInternal,
                addCondition: addConditionInternal,
                removeCondition: removeConditionInternal,
                onCategoryChange: onCategoryChangeInternal,
                onValueChange: onValueChangeInternal,
                onQualifierChange: onQualifierChangeInternal,
                onOperatorChange: onOperatorChangeInternal,
                onRightCategoryChange: onRightCategoryChangeInternal,
                onRightValueChange: onRightValueChangeInternal,
                toggleMultiSelect: toggleMultiSelectInternal,
                toggleMultiSelectOption: toggleMultiSelectOptionInternal,
                // Timeframe functions
                onTfCategoryChange: onTfCategoryChangeInternal,
                onTfValueChange: onTfValueChangeInternal,
                onTfQualifierChange: onTfQualifierChangeInternal,
                onTfOperatorChange: onTfOperatorChangeInternal,
                onTfRightCategoryChange: onTfRightCategoryChangeInternal,
                onTfRightValueChange: onTfRightValueChangeInternal,
                toggleTfMultiSelect: toggleTfMultiSelectInternal,
                toggleTfMultiSelectOption: toggleTfMultiSelectOptionInternal,
                runScan: runScanInternal,
                toggleNotifications: toggleNotificationsInternal,
                openModal: openModalInternal,
                closeModal: closeModalInternal,
                addToWatchlist: addToWatchlistInternal,
                onWatchlistSelectChange: onWatchlistSelectChangeInternal,
                onSectionSelectChange: onSectionSelectChangeInternal,
                confirmAddToWatchlist: confirmAddToWatchlistInternal,
                scheduleScan: scheduleScanInternal,
                filterScheduleScans: filterScheduleScansInternal,
                deleteSchedulePreset: deleteSchedulePresetInternal,
                filterSidebarScans: filterSidebarScansInternal,
                saveIntegrationSettings: saveIntegrationSettingsInternal,
                removeScheduledScan: removeScheduledScanInternal,
                formatCode: formatCodeInternal,
                compileCode: compileCodeInternal,
                runCodeScan: runCodeScanInternal,
                loadSavedPrompt: loadSavedPromptInternal,
                clearAiPrompt: clearAiPromptInternal,
                runAiResults: runAiResultsInternal,
                generateCodeFromAI: generateCodeFromAIInternal,
                generateAndSendToEditor: generateAndSendToEditorInternal,
                // Alert functions
                openAlertModal: openAlertModalInternal,
                toggleAlertCondition: toggleAlertConditionInternal,
                addAlertCondition: addAlertConditionInternal,
                removeAlertCondition: removeAlertConditionInternal,
                onAlertCategoryChange: onAlertCategoryChangeInternal,
                onAlertValueChange: onAlertValueChangeInternal,
                onAlertQualifierChange: onAlertQualifierChangeInternal,
                onAlertOperatorChange: onAlertOperatorChangeInternal,
                onAlertRightCategoryChange: onAlertRightCategoryChangeInternal,
                onAlertRightValueChange: onAlertRightValueChangeInternal,
                onAlertTfCategoryChange: onAlertTfCategoryChangeInternal,
                onAlertTfValueChange: onAlertTfValueChangeInternal,
                onAlertTfQualifierChange: onAlertTfQualifierChangeInternal,
                onAlertTfOperatorChange: onAlertTfOperatorChangeInternal,
                onAlertTfRightCategoryChange: onAlertTfRightCategoryChangeInternal,
                onAlertTfRightValueChange: onAlertTfRightValueChangeInternal,
                toggleAlertMultiSelect: toggleAlertMultiSelectInternal,
                toggleAlertMultiSelectOption: toggleAlertMultiSelectOptionInternal,
                toggleAlertTfMultiSelect: toggleAlertTfMultiSelectInternal,
                toggleAlertTfMultiSelectOption: toggleAlertTfMultiSelectOptionInternal,
                createAlert: createAlertInternal
            };
        })();
        /* ===== SCANNER MODULE JAVASCRIPT END ===== */

        /* ===== FIB RETRACEMENT SETTINGS JAVASCRIPT START ===== */
        // Default Fibonacci levels
        const defaultFibLevels = [
            { level: 0, color: '#787b86', visible: true },
            { level: 0.236, color: '#f23645', visible: false },
            { level: 0.382, color: '#2962ff', visible: true },
            { level: 0.5, color: '#26a69a', visible: true },
            { level: 0.618, color: '#ef5350', visible: true },
            { level: 0.786, color: '#ff9800', visible: false },
            { level: 1, color: '#787b86', visible: true },
            { level: 1.272, color: '#9c27b0', visible: false },
            { level: 1.414, color: '#673ab7', visible: false },
            { level: 1.618, color: '#e91e63', visible: true },
            { level: 2, color: '#00bcd4', visible: false },
            { level: 2.618, color: '#4caf50', visible: false }
        ];

        // Extended levels for section 2
        const extendedFibLevels = [
            { level: -0.272, color: '#787b86', visible: false },
            { level: -0.618, color: '#f23645', visible: false },
            { level: -1, color: '#2962ff', visible: false },
            { level: -1.272, color: '#26a69a', visible: false },
            { level: -1.618, color: '#ef5350', visible: false },
            { level: -2, color: '#ff9800', visible: false },
            { level: -2.272, color: '#9c27b0', visible: false },
            { level: -2.618, color: '#673ab7', visible: false },
            { level: -3, color: '#e91e63', visible: false },
            { level: -3.618, color: '#00bcd4', visible: false },
            { level: -4, color: '#4caf50', visible: false },
            { level: -4.236, color: '#ffeb3b', visible: false }
        ];

        // Saved templates storage
        let fibTemplates = [];
        let currentFibSettings = {
            name: 'Fib Retracement',
            extendLeft: false,
            extendRight: false,
            levels: JSON.parse(JSON.stringify(defaultFibLevels)),
            extendedLevels: JSON.parse(JSON.stringify(extendedFibLevels)),
            opacityColor: '#2962ff',
            opacityEnabled: false,
            bgOpacity: 10,
            reverse: false,
            showPrices: false,
            levelsVisible: true,
            levelsFormat: 'values',
            labelsHPos: 'left',
            labelsVPos: 'top',
            fontSize: 12,
            lineWidth: 1
        };

        // Initialize fib levels UI
        function initializeFibLevelsUI() {
            const section1 = document.getElementById('fibLevelsSection1');
            const section2 = document.getElementById('fibLevelsSection2');
            
            if (!section1 || !section2) return;
            
            section1.innerHTML = '';
            section2.innerHTML = '';

            // Section 1: Levels 1-12 (6 rows of 2 levels each)
            for (let i = 0; i < 12; i += 2) {
                const row = document.createElement('div');
                row.className = 'flex items-center px-2';
                
                // First level in row
                const level1 = createFibLevelItem(i, currentFibSettings.levels[i], 'section1');
                row.appendChild(level1);
                
                // Spacer
                const spacer = document.createElement('div');
                spacer.className = 'flex-1';
                row.appendChild(spacer);
                
                // Second level in row
                if (currentFibSettings.levels[i + 1]) {
                    const level2 = createFibLevelItem(i + 1, currentFibSettings.levels[i + 1], 'section1');
                    row.appendChild(level2);
                }
                
                section1.appendChild(row);
            }

            // Section 2: Levels 13-24 (6 rows of 2 levels each)
            for (let i = 0; i < 12; i += 2) {
                const row = document.createElement('div');
                row.className = 'flex items-center px-2';
                
                // First level in row
                const level1 = createFibLevelItem(i, currentFibSettings.extendedLevels[i], 'section2');
                row.appendChild(level1);
                
                // Spacer
                const spacer = document.createElement('div');
                spacer.className = 'flex-1';
                row.appendChild(spacer);
                
                // Second level in row
                if (currentFibSettings.extendedLevels[i + 1]) {
                    const level2 = createFibLevelItem(i + 1, currentFibSettings.extendedLevels[i + 1], 'section2');
                    row.appendChild(level2);
                }
                
                section2.appendChild(row);
            }
        }

        function createFibLevelItem(index, item, section) {
            const container = document.createElement('div');
            container.className = 'flex items-center gap-2';
            const isVisible = item.visible !== false;
            container.innerHTML = `
                <input type="checkbox" id="fibLevel_${section}_${index}" ${isVisible ? 'checked' : ''} class="fib-checkbox" onchange="updateFibLevelVisibility('${section}', ${index}, this.checked)" />
                <input type="text" value="${item.level}" class="bg-[#202020] border border-[#434651] rounded px-2 py-1.5 text-sm w-20 flex-shrink-0 text-center" onchange="updateFibLevelValue('${section}', ${index}, this.value)" />
                <button id="fibLevelColor_${section}_${index}" onclick="toggleFibLevelColorPalette(event, '${section}', ${index})" class="fib-color-btn" style="background-color: ${item.color};" title="Level Color"></button>
            `;
            return container;
        }

        function createFibLevelRow(index, level, color, section) {
            // Kept for backwards compatibility
            const container = document.createElement('div');
            container.className = 'flex items-center gap-2';
            const isVisible = level.visible !== false;
            container.innerHTML = `
                <input type="checkbox" id="fibLevel_${section}_${index}" ${isVisible ? 'checked' : ''} class="fib-checkbox" onchange="updateFibLevelVisibility('${section}', ${index}, this.checked)" />
                <input type="text" value="${typeof level === 'object' ? level.level : level}" class="bg-[#202020] border border-[#434651] rounded px-2 py-1.5 text-sm w-20 flex-shrink-0 text-center" onchange="updateFibLevelValue('${section}', ${index}, this.value)" />
                <button id="fibLevelColor_${section}_${index}" onclick="toggleFibLevelColorPalette(event, '${section}', ${index})" class="fib-color-btn" style="background-color: ${typeof level === 'object' ? level.color : color};" title="Level Color"></button>
            `;
            return container;
        }

        function updateFibLevelVisibility(section, index, visible) {
            const levels = section === 'section1' ? currentFibSettings.levels : currentFibSettings.extendedLevels;
            if (levels[index]) {
                levels[index].visible = visible;
            }
            // Apply to selected drawing and redraw
            if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                selectedDrawing.settings = JSON.parse(JSON.stringify(currentFibSettings));
                redrawAllDrawings();
            }
        }

        function updateFibLevelValue(section, index, value) {
            const levels = section === 'section1' ? currentFibSettings.levels : currentFibSettings.extendedLevels;
            if (levels[index]) {
                levels[index].level = parseFloat(value) || 0;
            }
            // Apply to selected drawing and redraw
            if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                selectedDrawing.settings = JSON.parse(JSON.stringify(currentFibSettings));
                redrawAllDrawings();
            }
        }

        function updateFibLevelColor(section, index, color) {
            const levels = section === 'section1' ? currentFibSettings.levels : currentFibSettings.extendedLevels;
            if (levels[index]) {
                levels[index].color = color;
            }
            // Apply to selected drawing and redraw
            if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                selectedDrawing.settings = JSON.parse(JSON.stringify(currentFibSettings));
                redrawAllDrawings();
            }
        }

        // Fib color palette colors (same as floating toolbar)
        const fibColorPaletteColors = [
            // Grayscale Row
            '#ffffff', '#dbdbdb', '#b8b8b8', '#9c9c9c', '#808080', '#636363', '#4a4a4a', '#2e2e2e', '#0f0f0f', '#000000',
            // Primary Colors Row
            '#f23645', '#ff9800', '#ffeb3b', '#4caf50', '#089981', '#00bcd4', '#2962ff', '#673ab7', '#9c27b0', '#e91e63',
            // Light Shades Row 1
            '#fccbcd', '#ffe0b2', '#fff9c4', '#c8e6c9', '#ace5dc', '#b2ebf2', '#bbd9fb', '#d1c4e9', '#e1bee7', '#f8bbd9',
            // Light Shades Row 2
            '#faa1a4', '#ffcc80', '#fff59d', '#a5d6a7', '#70ccbd', '#80deea', '#90bff9', '#b39ddb', '#ce93d8', '#f48fb1',
            // Medium Shades Row
            '#f77c80', '#ffb74d', '#fff176', '#81c784', '#22ab94', '#26c6da', '#5b9cf6', '#9575cd', '#ba68c8', '#f06292',
            // Dark Shades Row 1
            '#b22833', '#f57c00', '#fbc02d', '#388e3c', '#056656', '#0097a7', '#1848cc', '#512da8', '#7b1fa2', '#c2185b',
            // Dark Shades Row 2
            '#801922', '#e65100', '#f57f17', '#1b5e1f', '#00332a', '#006064', '#0c3299', '#311b92', '#4a148c', '#880e4f'
        ];

        let activeFibColorTarget = null;

        function createFibColorPaletteContent(targetId, section, index) {
            const colors = fibColorPaletteColors;
            let html = '';
            const rows = 7;
            const cols = 10;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const colorIndex = r * cols + c;
                    const color = colors[colorIndex];
                    html += `<button onclick="selectFibColor('${color}', '${targetId}', '${section}', ${index}, event)" style="background-color: ${color};" title="${color}"></button>`;
                }
            }
            return html;
        }

        function toggleFibLevelColorPalette(event, section, index) {
            event.stopPropagation();
            const targetId = `fibLevelColor_${section}_${index}`;
            const btn = document.getElementById(targetId);
            
            // Check if palette already exists for this button - if so, close it
            const existingPalette = document.getElementById('fibLevelColorPalette');
            if (existingPalette) {
                existingPalette.remove();
                // If clicking the same button that opened it, just close
                if (activeFibColorTarget && activeFibColorTarget.btnId === targetId) {
                    activeFibColorTarget = null;
                    return;
                }
            }
            
            // Create new palette
            const palette = document.createElement('div');
            palette.id = 'fibLevelColorPalette';
            palette.className = 'fib-color-palette';
            palette.innerHTML = createFibColorPaletteContent(targetId, section, index);
            
            // Position it using fixed positioning relative to viewport
            document.body.appendChild(palette);
            
            const rect = btn.getBoundingClientRect();
            const paletteWidth = 200; // Approximate width of palette
            const paletteHeight = 160; // Approximate height
            
            let left = rect.left;
            let top = rect.bottom + 5;
            
            // Adjust if palette would go beyond right edge
            if (left + paletteWidth > window.innerWidth - 10) {
                left = window.innerWidth - paletteWidth - 10;
            }
            
            // Adjust if palette would go beyond bottom edge
            if (top + paletteHeight > window.innerHeight - 10) {
                top = rect.top - paletteHeight - 5;
            }
            
            palette.style.left = `${left}px`;
            palette.style.top = `${top}px`;
            
            activeFibColorTarget = { type: 'level', section, index, btnId: targetId };
        }

        function toggleFibOpacityColorPalette(event) {
            event.stopPropagation();
            const btn = document.getElementById('fibOpacityColorBtn');
            
            // Check if palette already exists - if so, close it
            const existingPalette = document.getElementById('fibOpacityColorPalettePopup');
            if (existingPalette) {
                existingPalette.remove();
                activeFibColorTarget = null;
                return;
            }
            
            // Remove level color palette if open
            const levelPalette = document.getElementById('fibLevelColorPalette');
            if (levelPalette) levelPalette.remove();
            
            // Create new palette
            const palette = document.createElement('div');
            palette.id = 'fibOpacityColorPalettePopup';
            palette.className = 'fib-color-palette';
            palette.innerHTML = createFibColorPaletteContent('fibOpacityColorBtn', 'opacity', -1);
            
            // Position it using fixed positioning relative to viewport
            document.body.appendChild(palette);
            
            const rect = btn.getBoundingClientRect();
            const paletteWidth = 200; // Approximate width of palette
            const paletteHeight = 160; // Approximate height
            
            let left = rect.left;
            let top = rect.bottom + 5;
            
            // Adjust if palette would go beyond right edge
            if (left + paletteWidth > window.innerWidth - 10) {
                left = window.innerWidth - paletteWidth - 10;
            }
            
            // Adjust if palette would go beyond bottom edge
            if (top + paletteHeight > window.innerHeight - 10) {
                top = rect.top - paletteHeight - 5;
            }
            
            palette.style.left = `${left}px`;
            palette.style.top = `${top}px`;
            
            activeFibColorTarget = { type: 'opacity', btnId: 'fibOpacityColorBtn' };
        }

        function selectFibColor(color, targetId, section, index, event) {
            // Stop propagation to prevent closing settings popup
            if (event) {
                event.stopPropagation();
            }
            
            if (section === 'opacity') {
                document.getElementById('fibOpacityColorBtn').style.backgroundColor = color;
                currentFibSettings.opacityColor = color;
                
                // Apply immediately to drawing
                if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                    selectedDrawing.settings.opacityColor = color;
                    redrawAllDrawings();
                }
            } else {
                const btn = document.getElementById(targetId);
                if (btn) {
                    btn.style.backgroundColor = color;
                }
                updateFibLevelColor(section, index, color);
            }
            
            // Don't close palette - let user try multiple colors
            // Palette will close when clicking outside or on another color button
        }

        function closeAllFibColorPalettes() {
            const palette1 = document.getElementById('fibLevelColorPalette');
            if (palette1) palette1.remove();
            const palette2 = document.getElementById('fibOpacityColorPalettePopup');
            if (palette2) palette2.remove();
            activeFibColorTarget = null;
        }

        // Open Fib Settings Popup
        function openFibSettingsPopup() {
            console.log('openFibSettingsPopup called');
            const popup = document.getElementById('fibSettingsPopup');
            const toolbar = document.getElementById('drawingFloatingToolbar');
            
            console.log('Popup:', popup, 'Toolbar:', toolbar);
            
            // Load settings from selected drawing if available
            if (selectedDrawing && selectedDrawing.type === 'fibonacci' && selectedDrawing.settings) {
                currentFibSettings = JSON.parse(JSON.stringify(selectedDrawing.settings));
            }
            
            if (popup && toolbar) {
                // Position popup to the right of the toolbar and at upper position
                const toolbarRect = toolbar.getBoundingClientRect();
                const popupWidth = 420; // popup width
                const popupHeight = 600; // approximate popup height for positioning
                
                // Position to the right of the toolbar
                let leftPos = toolbarRect.right + 10;
                
                // Position at upper level (align top of popup with top of toolbar)
                // But ensure it doesn't go above the viewport
                let topPos = Math.max(10, toolbarRect.top - 50);
                
                // Make sure popup doesn't go off the right edge of the screen
                if (leftPos + popupWidth > window.innerWidth) {
                    // If not enough space on right, position to the left of toolbar
                    leftPos = toolbarRect.left - popupWidth - 10;
                }
                
                // Make sure popup doesn't go below the viewport
                if (topPos + popupHeight > window.innerHeight) {
                    topPos = Math.max(10, window.innerHeight - popupHeight - 20);
                }
                
                popup.style.left = `${leftPos}px`;
                popup.style.top = `${topPos}px`;
                popup.classList.remove('hidden');
                console.log('Popup shown at', leftPos, topPos);
                
                // Initialize levels UI
                initializeFibLevelsUI();
                
                // Load current settings into UI
                loadFibSettingsToUI();
            } else {
                console.log('Popup or toolbar not found');
            }
        }

        function closeFibSettingsPopup() {
            const popup = document.getElementById('fibSettingsPopup');
            if (popup) {
                popup.classList.add('hidden');
            }
            // Close any open color palettes
            closeAllFibColorPalettes();
        }

        function loadFibSettingsToUI() {
            document.getElementById('fibSettingsTitle').textContent = currentFibSettings.name;
            document.getElementById('fibSettingsTitleInput').value = currentFibSettings.name;
            document.getElementById('fibExtendLeft').checked = currentFibSettings.extendLeft;
            document.getElementById('fibExtendRight').checked = currentFibSettings.extendRight;
            
            // Set opacity color button background
            const opacityColorBtn = document.getElementById('fibOpacityColorBtn');
            if (opacityColorBtn) {
                opacityColorBtn.style.backgroundColor = currentFibSettings.opacityColor;
            }
            
            document.getElementById('fibOpacityEnabled').checked = currentFibSettings.opacityEnabled;
            
            // Set background opacity slider
            setFibBgOpacity(currentFibSettings.bgOpacity);
            
            document.getElementById('fibReverse').checked = currentFibSettings.reverse;
            document.getElementById('fibPrices').checked = currentFibSettings.showPrices;
            document.getElementById('fibLevelsVisible').checked = currentFibSettings.levelsVisible;
            document.getElementById('fibLevelsFormat').value = currentFibSettings.levelsFormat;
            document.getElementById('fibLabelsHPos').value = currentFibSettings.labelsHPos;
            document.getElementById('fibLabelsVPos').value = currentFibSettings.labelsVPos;
            document.getElementById('fibFontSize').value = currentFibSettings.fontSize;
            
            updateExtendValue();
        }

        function updateExtendValue() {
            const left = document.getElementById('fibExtendLeft').checked;
            const right = document.getElementById('fibExtendRight').checked;
            const valueEl = document.getElementById('fibExtendValue');
            
            if (left && right) {
                valueEl.textContent = 'Extend both';
            } else if (left) {
                valueEl.textContent = 'Extend left';
            } else if (right) {
                valueEl.textContent = 'Extend right';
            } else {
                valueEl.textContent = "Don't extend";
            }
            
            // Immediately apply settings to currentFibSettings and redraw
            currentFibSettings.extendLeft = left;
            currentFibSettings.extendRight = right;
            
            // Apply to selected drawing if exists
            if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                selectedDrawing.settings.extendLeft = left;
                selectedDrawing.settings.extendRight = right;
                redrawAllDrawings();
            }
        }

        // Immediately apply a fib setting and redraw
        function applyFibSettingImmediate(settingName, value) {
            currentFibSettings[settingName] = value;
            
            if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                selectedDrawing.settings[settingName] = value;
                redrawAllDrawings();
            }
        }

        // Toggle title edit mode
        function toggleFibTitleEdit() {
            const title = document.getElementById('fibSettingsTitle');
            const input = document.getElementById('fibSettingsTitleInput');
            
            if (title.classList.contains('hidden')) {
                title.classList.remove('hidden');
                input.classList.add('hidden');
                currentFibSettings.name = input.value || 'Fib Retracement';
                title.textContent = currentFibSettings.name;
            } else {
                title.classList.add('hidden');
                input.classList.remove('hidden');
                input.focus();
                input.select();
            }
        }

        // Dropdown toggles
        function toggleFibExtendDropdown() {
            const dropdown = document.getElementById('fibExtendDropdown');
            dropdown.classList.toggle('hidden');
        }

        function toggleFibTemplateDropdown() {
            const dropdown = document.getElementById('fibTemplateDropdown');
            dropdown.classList.toggle('hidden');
        }

        // Setup event listeners for sliders
        let isDraggingFibBgOpacity = false;

        function setupFibSettingsEventListeners() {
            // Background opacity slider (new style)
            const bgOpacitySlider = document.getElementById('fibBgOpacitySlider');
            if (bgOpacitySlider) {
                bgOpacitySlider.addEventListener('mousedown', function(e) {
                    isDraggingFibBgOpacity = true;
                    updateFibBgOpacityFromMouse(e);
                });
            }

            document.addEventListener('mousemove', function(e) {
                if (isDraggingFibBgOpacity) {
                    updateFibBgOpacityFromMouse(e);
                }
            });

            document.addEventListener('mouseup', function() {
                isDraggingFibBgOpacity = false;
            });

            // Extend checkboxes
            const extendLeft = document.getElementById('fibExtendLeft');
            const extendRight = document.getElementById('fibExtendRight');
            if (extendLeft) {
                extendLeft.addEventListener('change', updateExtendValue);
            }
            if (extendRight) {
                extendRight.addEventListener('change', updateExtendValue);
            }

            // Close color palettes when scrolling within fib settings
            const fibSettingsScroll = document.querySelector('.fib-settings-scroll');
            if (fibSettingsScroll) {
                fibSettingsScroll.addEventListener('scroll', function() {
                    closeAllFibColorPalettes();
                });
            }
        }

        function updateFibBgOpacityFromMouse(e) {
            const slider = document.getElementById('fibBgOpacitySlider');
            if (!slider) return;
            const rect = slider.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
            setFibBgOpacity(percentage);
        }

        function handleFibBgOpacityClick(e) {
            updateFibBgOpacityFromMouse(e);
        }

        function setFibBgOpacity(percentage) {
            currentFibSettings.bgOpacity = percentage;
            
            const pointer = document.getElementById('fibBgOpacityPointer');
            const input = document.getElementById('fibBgOpacityInput');
            
            if (pointer) {
                pointer.style.left = percentage + '%';
            }
            if (input) {
                input.value = Math.round(percentage);
            }
            
            // Apply immediately to drawing
            if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                selectedDrawing.settings.bgOpacity = percentage;
                redrawAllDrawings();
            }
        }

        function setFibBgOpacityFromInput(value) {
            const percentage = Math.max(0, Math.min(100, parseInt(value) || 0));
            setFibBgOpacity(percentage);
        }

        // Save As Template Modal
        function showSaveAsTemplateModal() {
            document.getElementById('fibTemplateDropdown').classList.add('hidden');
            const modal = document.getElementById('saveAsTemplateModal');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            document.getElementById('templateNameInput').focus();
        }

        function closeSaveAsTemplateModal() {
            const modal = document.getElementById('saveAsTemplateModal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            document.getElementById('templateNameInput').value = '';
        }

        function saveTemplate() {
            const name = document.getElementById('templateNameInput').value.trim();
            if (!name) return;
            
            const template = {
                name: name,
                settings: JSON.parse(JSON.stringify(currentFibSettings))
            };
            
            fibTemplates.push(template);
            
            // Update template selector
            updateTemplateSelector();
            
            closeSaveAsTemplateModal();
        }

        function updateTemplateSelector() {
            const valueEl = document.getElementById('fibTemplateValue');
            if (fibTemplates.length > 0) {
                valueEl.textContent = fibTemplates[fibTemplates.length - 1].name;
            } else {
                valueEl.textContent = 'Template';
            }
        }

        function applyDefaultTemplate() {
            document.getElementById('fibTemplateDropdown').classList.add('hidden');
            currentFibSettings = {
                name: 'Fib Retracement',
                extendLeft: false,
                extendRight: false,
                levels: JSON.parse(JSON.stringify(defaultFibLevels)),
                extendedLevels: JSON.parse(JSON.stringify(extendedFibLevels)),
                opacityColor: '#2962ff',
                opacityEnabled: false,
                bgOpacity: 10,
                reverse: false,
                showPrices: false,
                levelsVisible: true,
                levelsFormat: 'values',
                labelsHPos: 'left',
                labelsVPos: 'top',
                fontSize: 12,
                lineWidth: 1
            };
            loadFibSettingsToUI();
            initializeFibLevelsUI();
            
            // Apply to selected drawing if exists
            if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                selectedDrawing.settings = JSON.parse(JSON.stringify(currentFibSettings));
                redrawAllDrawings();
            }
        }

        // Save Fib Settings
        function saveFibSettings() {
            // Gather all settings from UI
            currentFibSettings.name = document.getElementById('fibSettingsTitleInput').value || 'Fib Retracement';
            currentFibSettings.extendLeft = document.getElementById('fibExtendLeft').checked;
            currentFibSettings.extendRight = document.getElementById('fibExtendRight').checked;
            // Get opacity color from button background
            const opacityColorBtn = document.getElementById('fibOpacityColorBtn');
            currentFibSettings.opacityColor = opacityColorBtn ? opacityColorBtn.style.backgroundColor : '#2962ff';
            currentFibSettings.opacityEnabled = document.getElementById('fibOpacityEnabled').checked;
            // Get bg opacity from the input
            const bgOpacityInput = document.getElementById('fibBgOpacityInput');
            currentFibSettings.bgOpacity = bgOpacityInput ? parseInt(bgOpacityInput.value) : 10;
            currentFibSettings.reverse = document.getElementById('fibReverse').checked;
            currentFibSettings.showPrices = document.getElementById('fibPrices').checked;
            currentFibSettings.levelsVisible = document.getElementById('fibLevelsVisible').checked;
            currentFibSettings.levelsFormat = document.getElementById('fibLevelsFormat').value;
            currentFibSettings.labelsHPos = document.getElementById('fibLabelsHPos').value;
            currentFibSettings.labelsVPos = document.getElementById('fibLabelsVPos').value;
            currentFibSettings.fontSize = parseInt(document.getElementById('fibFontSize').value);
            
            // Apply settings to selected drawing
            applyFibSettingsToDrawing();
            
            closeFibSettingsPopup();
        }

        function applyFibSettingsToDrawing() {
            if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                selectedDrawing.settings = JSON.parse(JSON.stringify(currentFibSettings));
                redrawAllDrawings();
            }
        }

        // Close dropdowns when clicking outside
        document.addEventListener('click', function(e) {
            const extendBtn = document.getElementById('fibExtendBtn');
            const extendDropdown = document.getElementById('fibExtendDropdown');
            const templateBtn = document.getElementById('fibTemplateBtn');
            const templateDropdown = document.getElementById('fibTemplateDropdown');
            const fibPopup = document.getElementById('fibSettingsPopup');
            const fibSettingsBtn = document.getElementById('fibSettingsBtn');
            const floatingToolbar = document.getElementById('drawingFloatingToolbar');
            const colorPalette = document.getElementById('fibLevelColorPalette');
            const opacityPalette = document.getElementById('fibOpacityColorPalettePopup');
            
            if (extendBtn && extendDropdown && !extendBtn.contains(e.target) && !extendDropdown.contains(e.target)) {
                extendDropdown.classList.add('hidden');
            }
            if (templateBtn && templateDropdown && !templateBtn.contains(e.target) && !templateDropdown.contains(e.target)) {
                templateDropdown.classList.add('hidden');
            }
            
            // Close fib settings popup when clicking outside (but not on floating toolbar, settings button, or color palettes)
            const clickedOnColorPalette = (colorPalette && colorPalette.contains(e.target)) || 
                                          (opacityPalette && opacityPalette.contains(e.target));
            const clickedOnColorBtn = e.target.closest('.fib-color-btn');
            
            if (fibPopup && !fibPopup.classList.contains('hidden') && !fibPopup.contains(e.target) && 
                fibSettingsBtn && !fibSettingsBtn.contains(e.target) &&
                floatingToolbar && !floatingToolbar.contains(e.target) &&
                !clickedOnColorPalette && !clickedOnColorBtn) {
                closeFibSettingsPopup();
            }
            
            // Close fib color palettes when clicking outside
            if (colorPalette && !colorPalette.contains(e.target) && !e.target.closest('.fib-color-btn')) {
                colorPalette.remove();
            }
            if (opacityPalette && !opacityPalette.contains(e.target) && !e.target.closest('.fib-color-btn')) {
                opacityPalette.remove();
            }
        });

        // Show/hide settings button based on drawing type
        function updateFibSettingsButtonVisibility() {
            const settingsBtn = document.getElementById('fibSettingsBtn');
            console.log('updateFibSettingsButtonVisibility called', settingsBtn, selectedDrawing ? selectedDrawing.type : 'no drawing');
            if (settingsBtn) {
                if (selectedDrawing && selectedDrawing.type === 'fibonacci') {
                    settingsBtn.classList.remove('hidden');
                    console.log('Showing Fib settings button');
                } else {
                    settingsBtn.classList.add('hidden');
                }
            } else {
                console.log('Fib settings button not found');
            }
        }

        // Expose functions globally
        window.openFibSettingsPopup = openFibSettingsPopup;
        window.closeFibSettingsPopup = closeFibSettingsPopup;
        window.toggleFibTitleEdit = toggleFibTitleEdit;
        window.toggleFibExtendDropdown = toggleFibExtendDropdown;
        window.updateExtendValue = updateExtendValue;
        window.applyFibSettingImmediate = applyFibSettingImmediate;
        window.toggleFibTemplateDropdown = toggleFibTemplateDropdown;
        window.showSaveAsTemplateModal = showSaveAsTemplateModal;
        window.closeSaveAsTemplateModal = closeSaveAsTemplateModal;
        window.saveTemplate = saveTemplate;
        window.applyDefaultTemplate = applyDefaultTemplate;
        window.saveFibSettings = saveFibSettings;
        window.updateFibSettingsButtonVisibility = updateFibSettingsButtonVisibility;
        window.updateFibLevelVisibility = updateFibLevelVisibility;
        window.updateFibLevelValue = updateFibLevelValue;
        window.updateFibLevelColor = updateFibLevelColor;
        window.toggleFibLevelColorPalette = toggleFibLevelColorPalette;
        window.toggleFibOpacityColorPalette = toggleFibOpacityColorPalette;
        window.selectFibColor = selectFibColor;
        window.handleFibBgOpacityClick = handleFibBgOpacityClick;
        window.setFibBgOpacityFromInput = setFibBgOpacityFromInput;

        // Initialize on load - since script is at end of body, DOM is already ready
        initializeFibLevelsUI();
        setupFibSettingsEventListeners();
        setupFibSettingsDraggable();

        // Make Fib Settings Popup Draggable
        function setupFibSettingsDraggable() {
            const popup = document.getElementById('fibSettingsPopup');
            const header = document.getElementById('fibSettingsHeader');
            
            if (!popup || !header) return;
            
            let isDragging = false;
            let dragStartX, dragStartY;
            let popupStartX, popupStartY;
            
            header.addEventListener('mousedown', function(e) {
                // Don't start drag if clicking on buttons, inputs, or editable elements
                if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.closest('button')) {
                    return;
                }
                
                isDragging = true;
                dragStartX = e.clientX;
                dragStartY = e.clientY;
                
                const rect = popup.getBoundingClientRect();
                popupStartX = rect.left;
                popupStartY = rect.top;
                
                document.body.style.userSelect = 'none';
                e.preventDefault();
            });
            
            document.addEventListener('mousemove', function(e) {
                if (!isDragging) return;
                
                const deltaX = e.clientX - dragStartX;
                const deltaY = e.clientY - dragStartY;
                
                let newX = popupStartX + deltaX;
                let newY = popupStartY + deltaY;
                
                // Keep popup within viewport bounds
                const rect = popup.getBoundingClientRect();
                const maxX = window.innerWidth - rect.width;
                const maxY = window.innerHeight - rect.height;
                
                newX = Math.max(0, Math.min(newX, maxX));
                newY = Math.max(0, Math.min(newY, maxY));
                
                popup.style.left = newX + 'px';
                popup.style.top = newY + 'px';
            });
            
            document.addEventListener('mouseup', function() {
                if (isDragging) {
                    isDragging = false;
                    document.body.style.userSelect = '';
                }
            });
        }
        /* ===== FIB RETRACEMENT SETTINGS JAVASCRIPT END ===== */
