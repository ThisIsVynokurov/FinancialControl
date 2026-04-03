/**
 * Green+ Financial Control App
 * Minimal JavaScript for UI interactions
 */

import { applyCVD, resetCVD, CVD_TYPES } from "./cvd-lib/index.js";

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

/**
 * Initialize all app functionality
 */
function initializeApp() {
    setupCardToggles();
    setupNavigation();
    setupActionButtons();
    setupChartDots();
    loadExpensesFromCSV();
}

/**
 * Global state object for CVD features
 */
const cvdState = {
    isActive: false,
    scope: 'charts',
    type: CVD_TYPES.PROTANOPIA
};

/**
 * Setup collapsible expense cards
 */
function setupCardToggles() {
    const cardHeaders = document.querySelectorAll('.card-header');
    
    cardHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const toggleTarget = header.dataset.toggle;
            const content = document.getElementById(toggleTarget);
            
            if (content) {
                // Toggle collapsed state
                const isCollapsed = content.classList.contains('collapsed');
                
                if (isCollapsed) {
                    content.classList.remove('collapsed');
                    header.classList.remove('collapsed');
                } else {
                    content.classList.add('collapsed');
                    header.classList.add('collapsed');
                }
            }
        });
        
        // Add keyboard support
        header.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                header.click();
            }
        });
        
        // Make header focusable
        header.setAttribute('tabindex', '0');
        header.setAttribute('role', 'button');
        header.setAttribute('aria-expanded', 'true');
    });
}

/**
 * Setup bottom navigation
 */
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Remove active class from all items
            navItems.forEach(nav => {
                nav.classList.remove('active');
            });
            
            // Add active class to clicked item
            item.classList.add('active');
            
            // Get navigation target
            const navTarget = item.dataset.nav;
            
            // Here you would typically handle navigation/routing
            console.log(`Navigating to: ${navTarget}`);
            
            // Show feedback
            showNavigationFeedback(navTarget);
        });
        
        // Ensure proper accessibility
        item.setAttribute('role', 'tab');
        item.setAttribute('aria-selected', item.classList.contains('active'));
    });
}

/**
 * Show navigation feedback (optional enhancement)
 */
function showNavigationFeedback(target) {
    // You could add page transitions or loading states here
    // For this minimal implementation, we'll just update the document title
    const titles = {
        home: 'Green+ - Головна',
        calendar: 'Green+ - Календар',
        goals: 'Green+ - Цілі на місяць'
    };
    
    document.title = titles[target] || 'Green+ - Фінансовий контроль';
}

/**
 * Setup action control buttons (add/remove transactions)
 */
function setupActionButtons() {
    const settingsBtn = document.querySelector('[aria-label="Налаштування"]');
    const menu = document.getElementById('cvd-settings-menu');
    const overlay = document.getElementById('cvd-overlay');

    if (settingsBtn && menu) {
        settingsBtn.addEventListener('click', () => {
            menu.classList.toggle('active');
            overlay.style.display = menu.classList.contains('active') ? 'block' : 'none';
        });

        overlay.addEventListener('click', () => {
            menu.classList.remove('active');
            overlay.style.display = 'none';
        });
    }
    
    setupCvdControls();

    const addBtn = document.querySelector('.add-btn');
    if (addBtn) addBtn.addEventListener('click', handleAddTransaction);
}

/**
 * Handle add transaction action
 */
function handleAddTransaction() {
    console.log('Add transaction clicked');
    // In a real app, this would open a modal or navigate to add transaction page
    
    // Visual feedback
    showButtonFeedback('add');
}

/**
 * Handle remove transaction action
 */
function handleRemoveTransaction() {
    console.log('Remove transaction clicked');
    // In a real app, this would open delete confirmation or edit mode
    
    // Visual feedback
    showButtonFeedback('remove');
}

/**
 * Show button click feedback
 */
function showButtonFeedback(type) {
    // Create a subtle ripple effect or notification
    // For minimal implementation, we'll use console feedback
    const messages = {
        add: '➕ Додати нову транзакцію',
        remove: '➖ Видалити транзакцію'
    };
    
    console.log(messages[type]);
}

/**
 * Setup chart navigation dots
 */
function setupChartDots() {
    const dots = document.querySelectorAll('.dot');
    
    dots.forEach((dot, index) => {
        const chart = chartRegistry[index];

        dot.addEventListener('click', () => {
            // Remove active class from all dots
            dots.forEach(d => d.classList.remove('active'));
            
            // Add active class to clicked dot
            dot.classList.add('active');
            
            // Update chart view (in a real app, this would change the chart data)
            console.log(`Viewing chart page: ${index + 1}`);
            chart?.render();
        });
        
        // Add keyboard support
        dot.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                dot.click();
            }
        });
        
        // Make dots focusable and accessible
        dot.setAttribute('tabindex', '0');
        dot.setAttribute('role', 'button');
        dot.setAttribute('aria-label', `Сторінка графіка ${index + 1}`);
    });
}

/**
 * Update chart view (placeholder for future implementation)
 */
function updateChartView(pageIndex) {
    // In a real implementation, this would:
    // 1. Fetch data for the selected time period
    // 2. Update the chart SVG with new bars
    // 3. Update the x-axis labels
    // 4. Animate the transition
    
    console.log(`Chart updated to page ${pageIndex + 1}`);
}

/**
 * Optional: Add swipe gesture support for chart navigation
 */
function setupSwipeGestures() {
    const chartSection = document.querySelector('.chart-section');
    if (!chartSection) return;
    
    let touchStartX = 0;
    let touchEndX = 0;
    
    chartSection.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    
    chartSection.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, { passive: true });
    
    function handleSwipe() {
        const swipeThreshold = 50;
        const diff = touchStartX - touchEndX;
        
        if (Math.abs(diff) > swipeThreshold) {
            if (diff > 0) {
                // Swipe left - next page
                navigateChart('next');
            } else {
                // Swipe right - previous page
                navigateChart('previous');
            }
        }
    }
    
    function navigateChart(direction) {
        const dots = document.querySelectorAll('.dot');
        const activeDot = document.querySelector('.dot.active');
        const currentIndex = Array.from(dots).indexOf(activeDot);
        
        let newIndex;
        if (direction === 'next') {
            newIndex = (currentIndex + 1) % dots.length;
        } else {
            newIndex = (currentIndex - 1 + dots.length) % dots.length;
        }
        
        dots[newIndex].click();
    }
}

// Initialize swipe gestures (optional enhancement)
setupSwipeGestures();

/**
 * Utility: Debounce function for performance optimization
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Export for potential module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeApp,
        setupCardToggles,
        setupNavigation,
        setupActionButtons,
        setupChartDots
    };
}

/**
 * Set up event listeners for CVD control elements in the settings menu
 * Synchronizes interface toggles and buttons with the global CVD state
 */
function setupCvdControls() {
    const chartsToggle = document.getElementById('cvd-charts-only');
    const allPageToggle = document.getElementById('cvd-all-page');
    const typeButtons = document.querySelectorAll('.type-btn');

    const updateTypeButtonsUI = (activeType) => {
        typeButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.type === activeType);
        });
    };

    chartsToggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            cvdState.isActive = true;
            cvdState.scope = 'charts';
            allPageToggle.checked = false;
            

            if (cvdState.type === 'normal' || !cvdState.type) {
                cvdState.type = CVD_TYPES.PROTANOPIA;
            }
            updateTypeButtonsUI(cvdState.type.toLowerCase());
        } else {
            if (!allPageToggle.checked) {
                cvdState.isActive = false;
                updateTypeButtonsUI('normal');
            }
        }
        refreshCVD();
    });

    allPageToggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            cvdState.isActive = true;
            cvdState.scope = 'all';
            chartsToggle.checked = false;

            if (cvdState.type === 'normal' || !cvdState.type) {
                cvdState.type = CVD_TYPES.PROTANOPIA;
            }
            updateTypeButtonsUI(cvdState.type.toLowerCase());
        } else {
            if (!chartsToggle.checked) {
                cvdState.isActive = false;
                updateTypeButtonsUI('normal');
            }
        }
        refreshCVD();
    });

    typeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            
            if (type === 'normal') {
                cvdState.isActive = false;
                chartsToggle.checked = false;
                allPageToggle.checked = false;
                updateTypeButtonsUI('normal');
            } else {
                cvdState.type = CVD_TYPES[type.toUpperCase()];
                
                if (!cvdState.isActive) {
                    cvdState.isActive = true;
                    cvdState.scope = 'charts';
                    chartsToggle.checked = true;
                }
                updateTypeButtonsUI(type);
            }
            refreshCVD();
        });
    });
}

/**
 * Update the user interface by applying or resetting CVD filters based on current state 
 */
function refreshCVD() {
    const selector = `
        body, .app-container, .expenses-card, .card-header,
        .transaction, .control-btn, .add-btn, .remove-btn,
        .chart-container, .action-buttons-pill
    `;

    resetCVD();

    if (!cvdState.isActive) return;

    if (cvdState.scope === 'charts') {
        applyCVD({
            svgSelector: "#charts rect, #charts path, #charts text",
            type: cvdState.type
        });
    } else {
        applyCVD({
            htmlSelector: selector,
            svgSelector: "#charts rect, #charts path, #charts text",
            type: cvdState.type
        });
    }
}

let allExpenses = [];
let chartRegistry = [];

/**
 * Create charts
 */
function createChartRegistry() {
    return [
        yearlyExpensesChart('2023'),
        yearlyExpensesChart('2024'),
        yearlyExpensesChart('2025'),
        donutByCategoryChart('2024-05')
    ];
}

/**
 * Initialize charts
 */
function initCharts() {
    chartRegistry = createChartRegistry(allExpenses);

    setupChartDots();
    chartRegistry[0]?.render();
}

/**
 * Load the CSV file
 */
async function loadExpensesFromCSV() {
    try {
        const response = await fetch('final_dataset_with_comments(1-3).csv');
        const text = await response.text();

        allExpenses = parseCSV(text);

        renderExpensesCards(groupByDate(allExpenses));
        initCharts();
    } catch (e) {
        console.error ('Failed to upload CSV: ', e);
    }
}

/**
 * Parse CSV into an array of expense objects
 */
function parseCSV(text) {
    const lines = text.trim().split(/\r?\n/);
    lines.shift();

    return lines.map(line => {
        const [datetime, amount, category, store, comment] = line.split(',');
        const [datePart] = datetime.split(' ');

        return {
            datetime: datetime?.trim() ?? '',
            date: datePart?.trim() ?? '',
            amount: parseFloat(amount?.trim().replace(',', '.')) || 0,
            category: category?.trim() ?? '',
            store: store?.trim() ?? '',
            comment: comment?.trim() ?? ''
        };
    });
}

/**
 * Group expenses by date
 */
function groupByDate(expenses) {
    return expenses.reduce((acc, exp) => {
        acc[exp.date] ??= [];
        acc[exp.date].push(exp);
        return acc;
    }, {});
}

/**
 * Render all expense day cards
 */
function renderExpensesCards(groupedExpenses) {
    const root = document.getElementById('expenses-root');
    root.innerHTML = '';

    const dates = Object.keys(groupedExpenses).sort((a, b) => b.localeCompare(a));

    dates.forEach(date => {
        root.appendChild(createDayCard(date, groupedExpenses[date]));
    });

    setupCardToggles();
}

/**
 * Create a single expense card for one day
 */
function createDayCard(date, expenses) {
    const section = document.createElement('section');
    section.className = 'expenses-card';

    const header = document.createElement('header');
    header.className = 'card-header';
    header.dataset.toggle = date;

    header.innerHTML = `
        <h2 class="card-title">${formatDate(date)}</h2>
        <button class="toggle-btn">▽</button>
    `;

    const content = document.createElement('div');
    content.className = 'card-content';
    content.id = date;

    let total = 0;

    expenses.forEach(exp => {
        total += exp.amount;
        content.appendChild(createTransaction(exp));
    });

    content.appendChild(createTotal(total));

    section.appendChild(header);
    section.appendChild(content);

    return section;
}

/**
 * Create a transaction row
 */
function createTransaction(exp) {
    const div = document.createElement('div');
    div.className = `transaction ${exp.amount < 0 ? 'Light': 'income'}`;

    div.innerHTML = `
        <span class="transaction-desc">
            ${exp.category}${exp.store ? ', ' + exp.store : ''}
        </span>
        <span class="transaction-amount">
            ${exp.amount > 0 ? '+' : ''}${exp.amount.toFixed(2)} $
        </span>
    `;
    return div;
}

/**
 * Create a summary row
 */
function createTotal(total) {
    const div = document.createElement('div');
    div.className = 'transaction total';

    div.innerHTML = `
        <span class="transaction-desc">Усього</span>
        <span class="transaction-amount">
            ${total.toFixed(2)} ₴
        </span>
    `;
    return div;
}

/**
 * Format a date string for display
 */
function formatDate(dateStr) {
    return dateStr;
}

/**
 * Yearly expenses chart config
 */
function yearlyExpensesChart(year) {
    return {
        label: `Витрати ${year}`,
        render: () => renderChart(allExpenses, year)
    };
}

/**
 * Yearly expenses bar chart (grouped by month)
 */
function renderChart(expenses, year = '2023') {
    const svg = d3.select('#charts');
    svg.selectAll('*').remove();

    const width = 340;
    const height = 180;
    const margin = {top: 30, right: 20, left: 60, bottom: 40};

    svg.attr('width', width).attr('height', height);

    const monthly = d3.rollups(
        expenses.filter(d => d.amount < 0 && d.date.startsWith(year)),
        v => d3.sum(v, d => Math.abs(d.amount)),
        d => d.date.slice(0, 7)
    )
    .map(([month, total]) => ({month, total}))
    .sort((a, b) => a.month.localeCompare(b.month));

    if (!monthly.length) return;

    const x = d3.scaleBand()
        .domain(monthly.map(d => d.month))
        .range([margin.left, width - margin.right])
        .padding(0.25);
    
    const y = d3.scaleLinear()
        .domain([0, d3.max(monthly, d => d.total)])
        .nice()
        .range([height - margin.bottom, margin.top]);

    svg.selectAll('rect')
        .data(monthly)
        .enter()
        .append('rect')
        .attr('x', d => x(d.month))
        .attr('y', d => y(d.total))
        .attr('width', x.bandwidth())
        .attr('height', d => y(0) - y(d.total))
        .attr('rx', 4)
        .attr('fill', '#E96657');

    svg.append('g')
        .attr('transform', `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .selectAll('text')
        .attr('transform', 'rotate(-30)')
        .style('text-anchor', 'end');

    svg.append('g')
        .attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(4).tickFormat(d => `${Math.round(d)} $`));

    svg.append('text')
        .attr('x', width / 2)
        .attr('y', margin.top - 10)
        .attr('text-anchor', 'middle')
        .text(`Витрати за ${year} рік`)
        .style("font-weight", "bold")
        .attr("fill", "teal");

    requestAnimationFrame(() => {
        if (cvdState.isActive) refreshCVD();
    });
}

/**
 * Monthly category donut chart config
 */
function donutByCategoryChart(month) {
    return {
        label: `Витрати по категоріях ${month}`,
        render: () => renderDonutChart(allExpenses, month)
    };
}

/**
 * Monthly expenses donut chart (grouped by category)
 */
function renderDonutChart(expenses, month) {
    const svg = d3.select('#charts');
    svg.selectAll('*').remove();

    const width = 320;
    const height = 220;
    const margin = 10;
    const radius = Math.min(width, height) / 2.7 - margin;

    const g = svg.attr('width', width).attr('height', height).append('g').attr('transform', `translate(${width/2}, ${height/2 + 15})`);

    const filtered = expenses.filter(d => d.amount < 0 && d.date.startsWith(month));

    const byCategory = d3.rollups(
        filtered,
        v => d3.sum(v, d => Math.abs(d.amount)),
        d => d.category
    )
    .map(([category, total]) => ({category, total}));

    byCategory.sort((a, b) => b.total - a.total);

    const topN = 4;
    const topCategories = byCategory.slice(0, topN);
    const otherCategories = byCategory.slice(topN);

    if (otherCategories.length > 0) {
        const otherTotal = otherCategories.reduce((sum, d) => sum + d.total, 0);
        topCategories.push({category: 'Інші', total: otherTotal});
    }

    const color = d3.scaleOrdinal()
        .domain(topCategories.map(d => d.category))
        .range(['#00C591', '#4D9783', '#99C3B8', '#66A695', '#C5E1C8']);

    const pie = d3.pie()
        .value(d => d.total)(topCategories);

    const arc = d3.arc()
        .innerRadius(radius * 0.5)
        .outerRadius(radius);

    g.selectAll('path')
        .data(pie)
        .enter()
        .append('path')
        .attr('d', arc)
        .attr('fill', d => color(d.data.category))
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);

    g.selectAll('text')
        .data(pie)
        .enter()
        .append('text')
        .attr('transform', d => `translate(${arc.centroid(d)})`)
        .attr('text-anchor', 'middle')
        .attr('alignment-baseline', 'middle')
        .style('font-size', '10px')
        .text(d => d.data.category);

    svg.append('text')
        .attr('x', width/2)
        .attr('y', 30)
        .attr('text-anchor', 'middle')
        .text(`Категорії витрат за ${month}`)
        .style("font-weight", "bold")
        .attr("fill", "teal");

    requestAnimationFrame(() => {
        if (cvdState.isActive) refreshCVD();
    });
}