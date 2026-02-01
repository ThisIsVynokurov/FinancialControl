/**
 * Green+ Financial Control App
 * Minimal JavaScript for UI interactions
 */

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
    const addBtn = document.querySelector('.add-btn');
    const removeBtn = document.querySelector('.remove-btn');
    
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            handleAddTransaction();
        });
    }
    
    if (removeBtn) {
        removeBtn.addEventListener('click', () => {
            handleRemoveTransaction();
        });
    }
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
        dot.addEventListener('click', () => {
            // Remove active class from all dots
            dots.forEach(d => d.classList.remove('active'));
            
            // Add active class to clicked dot
            dot.classList.add('active');
            
            // Update chart view (in a real app, this would change the chart data)
            console.log(`Viewing chart page: ${index + 1}`);
            updateChartView(index);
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
 * Load the CSV file
 */
async function loadExpensesFromCSV() {
    try {
        const response = await fetch('final_dataset_with_comments(1-3).csv');
        const text = await response.text();

        const expenses = parseCSV(text);
        const grouped = groupByDate(expenses);

        renderExpensesCards(grouped);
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