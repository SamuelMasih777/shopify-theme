class SideCartItem extends HTMLElement {
    constructor() {
        super();
        this.variant_id = this.getAttribute('variant-id');
        this.itemCount = Number(this.getAttribute('item-count'));
        this.sideCart = this.closest('side-cart');
    }

    connectedCallback() {
        this.querySelectorAll('.cart-item-delete').forEach(btn => btn.addEventListener('click', this.clearLineItem.bind(this)));
        this.querySelectorAll('.cart-item-qty-plus').forEach(btn => btn.addEventListener('click', this.addQty.bind(this)));
        this.querySelectorAll('.cart-item-qty-minus').forEach(btn => btn.addEventListener('click', this.minusQty.bind(this)));
    }

    updateCart(updates) {
        fetch(window.Shopify.routes.root + 'cart/update.js', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({updates})})
        .then(response => response.json())
        .then(cart => { 
            this.sideCart.cart = cart;
            this.sideCart.buildCart(cart);
        });
    }

    addQty() {
        let updates = {};
        updates[this.variant_id] = this.itemCount + 1;
        this.sideCart.classList.remove('loaded');
        this.updateCart(updates);
    }

    minusQty() {
        let updates = {};
        updates[this.variant_id] = this.itemCount - 1;
        this.sideCart.classList.remove('loaded');
        this.updateCart(updates);
    }

    clearLineItem() {
        let updates = {};
        updates[this.variant_id] = 0;
        this.sideCart.classList.remove('loaded');
        this.updateCart(updates);
    }
}

customElements.define('side-cart-item', SideCartItem);

class SideCart extends HTMLElement {
    constructor() {
        super();
        console.log('SideCart constructor');
    }

    connectedCallback() {
        console.log('SideCart connected');
        this.drawer = this.closest('side-bar-drawer');
        this.itemTemplate = this.querySelector('template#side-cart-item');
        
        if (!this.itemTemplate) {
            console.error('SideCart: Template not found!');
        }
    }

    formatMoney(cents) {
        return '$' + (cents / 100).toFixed(2);
    }

    renderSideCartItem(context = {}) {
        const template = this.itemTemplate;
        if (!template) return document.createElement('div'); // Fallback

        // Clone the template content
        const clone = template.content.cloneNode(true);

        // Find the <side-cart-item> element within the cloned template
        const element = clone.querySelector('side-cart-item');
        if(!element) return clone; // Safety check

        // Set attributes dynamically based on context.item
        const item = context.item;
        element.setAttribute('variant-id', item.id);
        element.setAttribute('item-count', item.quantity);

        // API properties: item.image (string), item.title, item.price/final_line_price, item.quantity
        const imageUrl = item.image ? (item.image.includes('?') ? item.image + '&width=100' : item.image + '?width=100') : 'https://via.placeholder.com/100';
        const itemPrice = this.formatMoney(item.final_line_price);

        // Update InnerHTML with regex
        element.innerHTML = element.innerHTML
            .replace(/\$\$IMAGE_URL\$\$/g, imageUrl)
            .replace(/\$\$IMAGE_ALT\$\$/g, item.title || 'Product Image') 
            .replace(/\$\$ITEM_TITLE\$\$/g, item.product_title || item.title)
            .replace(/\$\$ITEM_PRICE\$\$/g, itemPrice)
            .replace(/\$\$ITEM_QUANTITY\$\$/g, item.quantity)
            .replace(/\$\$ITEM_VARIANT_TITLE\$\$/g, item.variant_title || '');

        return clone;
    }

    getCart() {
        fetch(window.Shopify.routes.root + 'cart.js')
        .then(response => response.json())
        .then(cart => { 
            console.log(cart);
            this.cart = cart;
            this.buildCart(cart);
        });
    }

    buildCart(cart) {
        this.querySelector('#cart-items').innerHTML = ''; // Reset InnerHTML of the div

        if(cart.items.length === 0) {
            this.querySelector('#cart-items').innerHTML = `<p>No items in your cart.</p>`;
        } else {
            cart.items.forEach(item => {
                const fragment = this.renderSideCartItem({ item });
                this.querySelector('#cart-items').appendChild(fragment);
            });
        }
            

        this.querySelector('#cart-total').innerHTML = `
            <div></div>
            <div>Total:</div>
            <div>${Shopify.formatMoney(cart.total_price)}</div>
        `;
        this.classList.add('loaded');
        this.drawer.open();
        this.updateHeaderBubble(cart);
    }

    updateHeaderBubble(cart) {
        const icon = document.getElementById('cart-icon-bubble');
        if (!icon) return;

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
    }

    addLineItem(line_item) {
        if(this.cart) {
            line_item.final_line_price = line_item.final_price * line_item.quantity;
            const existingLineItem = this.cart.items.find(item => item.id == line_item.id);

            if(existingLineItem) {
                existingLineItem.quantity = line_item.quantity;
                existingLineItem.final_line_price = line_item.final_line_price;
            } else {
                this.cart.items.push(line_item);
            }
    
            const accumulate = (items, prop) => {
                return items.reduce( function(a, b){
                    return a + b[prop];
                }, 0);
            }
        
            this.cart.total_price = accumulate(this.cart.items, 'final_line_price');
            
            this.buildCart(this.cart);
        } else {
            this.getCart();
        }
    }
    
}

customElements.define('side-cart', SideCart);

class SideBarDrawer extends HTMLElement {
    constructor() {
        super();
        this.overlay = this.querySelector('.side-bar-drawer__overlay');
        this.content = this.querySelector('.side-bar-drawer__content');
        
        if(this.overlay) {
            this.overlay.addEventListener('click', this.close.bind(this));
        }

        // Close on escape key
        this.addEventListener('keyup', (e) => {
            if(e.code === 'Escape') this.close();
        });

        // Listen for close buttons inside
        this.querySelectorAll('.side-bar-close').forEach(btn => {
            btn.addEventListener('click', this.close.bind(this));
        });
    }

    open() {
        this.setAttribute('open', '');
        document.body.style.overflow = 'hidden'; // Prevent background scrolling
    }

    close() {
        this.removeAttribute('open');
        document.body.style.overflow = '';
    }
}

customElements.define('side-bar-drawer', SideBarDrawer);