document.addEventListener('DOMContentLoaded', () => {
    const cartIcon = document.getElementById('cart-icon-bubble');
    const sideDrawer = document.querySelector('side-bar-drawer');
    const sideCart = document.querySelector('side-cart');

    // AJAX Add to Cart
    document.addEventListener('submit', (e) => {
        const form = e.target;
        const action = form.getAttribute('action') || '';
        if (action.includes('/cart/add') && form.getAttribute('method') === 'post') {
            e.preventDefault();
            
            const submitBtn = form.querySelector('[type="submit"]');
            if(submitBtn) {
                submitBtn.setAttribute('disabled', 'disabled');
                submitBtn.classList.add('loading');
            }

            const formData = new FormData(form);
            
            fetch(window.Shopify.routes.root + 'cart/add.js', {
                method: 'POST',
                body: formData
            })
            .then(response => {
                return response.json();
            })
            .then(data => {
                // Open Drawer
                if(sideDrawer) sideDrawer.open();
                
                // Refresh Cart Component
                if (sideCart && typeof sideCart.getCart === 'function') {
                    sideCart.getCart();
                }

                // Update Header Bubble
                fetch(window.Shopify.routes.root + 'cart.js')
                    .then(res => res.json())
                    .then(cart => {
                        const icon = document.getElementById('cart-icon-bubble');
                        let bubble = icon.querySelector('.cart-count-bubble');
                        
                        if (cart.item_count > 0) {
                            if (!bubble) {
                                bubble = document.createElement('div');
                                bubble.classList.add('cart-count-bubble');
                                bubble.innerHTML = `<span aria-hidden="true"></span><span class="visually-hidden"></span>`;
                                icon.appendChild(bubble);
                            }
                            bubble.querySelector('span[aria-hidden="true"]').textContent = cart.item_count;
                            bubble.querySelector('.visually-hidden').textContent = cart.item_count;
                        } else if (bubble) {
                            bubble.remove();
                        }
                    });
            })
            .catch((error) => {
                console.error('Error:', error);
            })
            .finally(() => {
                if(submitBtn) {
                    submitBtn.removeAttribute('disabled');
                    submitBtn.classList.remove('loading');
                }
            });
        }
    });

    if (cartIcon && sideDrawer) {
        cartIcon.addEventListener('click', (e) => {
            e.preventDefault();
            sideDrawer.open();
            
            // Optionally refresh on open
             if (sideCart && typeof sideCart.getCart === 'function' && !sideCart.classList.contains('loaded')) {
                 sideCart.getCart();
             }
        });
    }
});