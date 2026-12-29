import { useState, useEffect } from 'react';
import { CartItem, Country, PageRoute } from './types';
import { productData, architecturalProductData, countriesList, getTieredUnitPrice, getSheetDiscountPercent } from './data/siteData';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { CountryModal } from './components/CountryModal';
import { SearchModal } from './components/SearchModal';
import { CheckoutModal } from './components/CheckoutModal';
import { CheckoutSuccessModal } from './components/CheckoutSuccessModal';
import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { ArchitecturalProductPage, CustomSheetPayload } from './pages/ArchitecturalProductPage';
import { ContactPage } from './pages/ContactPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AdminPage } from './pages/AdminPage';
import { PolicyPage } from './pages/PolicyPage';
import { TrackOrderPage } from './pages/TrackOrderPage';


export default function App() {
  // Current route management with popstate support
  const [currentRoute, setCurrentRoute] = useState<PageRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tx_ref') || params.get('transaction_id')) {
      return '/checkout';
    }
    const path = window.location.pathname as PageRoute;
    const validRoutes: PageRoute[] = [
      '/',
      '/products/smarttint-pro-instant-privacy-climate-control',
      '/products/architectural-window-tint-sheets',
      '/pages/contact',
      '/track',
      '/cart',
      '/checkout',
      '/admin',
      '/policies/refund-policy',
      '/policies/privacy-policy',
      '/policies/terms-of-service',
      '/policies/contact-information'
    ];
    return validRoutes.includes(path) ? path : '/';
  });

  // Cart state — always empty until the customer adds an item
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('auratint_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((item) => item && item.id !== 'cart-1');
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Shipping protection state (persisted)
  const [shippingProtection, setShippingProtection] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('auratint_shipping_protection');
      if (saved !== null) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return true;
  });

  // Modals state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isCheckoutSuccessOpen, setIsCheckoutSuccessOpen] = useState(false);

  // Completed order details
  const [orderDetails, setOrderDetails] = useState<{
    orderNumber: string;
    totalPaid: number;
    shippingProtection: boolean;
    customerEmail?: string;
    customerName?: string;
  } | null>(null);

  // Localization / Currency state
  const [currentCountry, setCurrentCountry] = useState<Country>(countriesList[0]);

  // Sync cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('auratint_cart', JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  // Sync shipping protection to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('auratint_shipping_protection', JSON.stringify(shippingProtection));
    } catch {
      // ignore
    }
  }, [shippingProtection]);

  // Handle browser back / forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tx_ref') || params.get('transaction_id')) {
        setCurrentRoute('/checkout');
        return;
      }
      const path = window.location.pathname as PageRoute;
      setCurrentRoute(path || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Safe navigation handler
  const handleNavigate = (route: PageRoute) => {
    setCurrentRoute(route);
    try {
      // Preserve ?ref= when navigating straight to /track?ref=...
      if (route !== '/track' || !window.location.search.includes('ref=')) {
        window.history.pushState({}, '', route);
      }
    } catch {
      // fallback in restricted iframes
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrackOrder = (txRef: string) => {
    const cleanRef = txRef.trim().toUpperCase();
    try {
      if (cleanRef) localStorage.setItem('auratint_last_tracking_ref', cleanRef);
      window.history.pushState({}, '', cleanRef ? `/track?ref=${encodeURIComponent(cleanRef)}` : '/track');
    } catch {
      // fallback in restricted iframes
    }
    setCurrentRoute('/track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cart actions with tiered pricing
  const handleAddToCart = (quantity: number = 1, customUnitPrice?: number) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.productId === productData.id);
      const newQty = existing ? existing.quantity + quantity : quantity;
      const unitPrice = customUnitPrice !== undefined 
        ? customUnitPrice 
        : getTieredUnitPrice(productData.price, newQty);

      if (existing) {
        return prev.map(item =>
          item.productId === productData.id
            ? { 
                ...item, 
                quantity: newQty,
                price: getTieredUnitPrice(productData.price, newQty)
              }
            : item
        );
      }
      return [
        ...prev,
        {
          id: `cart-${Date.now()}`,
          productId: productData.id,
          title: productData.title,
          variantTitle: 'Default Title - 5% to 60% PDLC Film + Remote Control',
          price: unitPrice,
          originalPrice: productData.compareAtPrice,
          quantity: newQty,
          image: productData.images[0]
        }
      ];
    });
    setIsCartOpen(true);
  };

  const handleAddCustomSheetToCart = (payload: CustomSheetPayload) => {
    const dimKey = `${payload.finish.id}-${payload.width}x${payload.length}-${payload.unit}`;
    const variantTitle = `${payload.finish.shortLabel} · ${payload.width} ${payload.unit} W × ${payload.length} ${payload.unit} L (${payload.areaSqFt} sq ft)`;

    setCartItems(prev => {
      const existing = prev.find(
        item => item.productId === architecturalProductData.id && item.id === `sheet-${dimKey}`
      );
      if (existing && existing.customSheet) {
        const newQty = existing.quantity + payload.quantity;
        const totalArea = existing.customSheet.areaSqFt * newQty;
        const discountPct = getSheetDiscountPercent(totalArea, newQty);
        const unitPrice = Math.round(existing.customSheet.unitBasePrice * (1 - discountPct / 100) * 100) / 100;
        return prev.map(item =>
          item.id === existing.id
            ? {
                ...item,
                quantity: newQty,
                price: unitPrice,
                tierDiscountPercent: discountPct
              }
            : item
        );
      }

      const unitBasePrice = Math.round(payload.areaSqFt * payload.finish.pricePerSqFt * 100) / 100;
      const newItem: CartItem = {
        id: `sheet-${dimKey}`,
        productId: architecturalProductData.id,
        title: architecturalProductData.title,
        variantTitle,
        price: payload.unitPrice,
        originalPrice: payload.unitComparePrice,
        quantity: payload.quantity,
        image:
          payload.finish.id === 'arch-solar-charcoal'
            ? architecturalProductData.images[1]
            : payload.finish.id === 'arch-silver-mirror'
            ? architecturalProductData.images[2]
            : architecturalProductData.images[0],
        tierDiscountPercent: payload.discountPercent,
        customSheet: {
          finishId: payload.finish.id,
          finishName: payload.finish.name,
          width: payload.width,
          length: payload.length,
          unit: payload.unit,
          areaSqFt: payload.areaSqFt,
          unitBasePrice,
          unitComparePrice: payload.unitComparePrice
        }
      };

      return [...prev, newItem];
    });
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCartItems(prev => {
      return prev
        .map(item => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (item.customSheet) {
              const totalArea = item.customSheet.areaSqFt * newQty;
              const discountPct = getSheetDiscountPercent(totalArea, newQty);
              const newPrice = Math.round(item.customSheet.unitBasePrice * (1 - discountPct / 100) * 100) / 100;
              return { ...item, quantity: newQty, price: newPrice, tierDiscountPercent: discountPct };
            }
            const newPrice = item.productId === productData.id
              ? getTieredUnitPrice(productData.price, newQty)
              : item.price;
            return { ...item, quantity: newQty, price: newPrice };
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null);
    });
  };

  const handleRemoveItem = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Render current active page
  const renderPage = () => {
    switch (currentRoute) {
      case '/':
        return (
          <HomePage
            onNavigate={handleNavigate}
            currentCountry={currentCountry}
          />
        );
      case '/products/smarttint-pro-instant-privacy-climate-control':
        return (
          <ProductPage
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
            currentCountry={currentCountry}
            shippingProtection={shippingProtection}
            onToggleShippingProtection={setShippingProtection}
          />
        );
      case '/products/architectural-window-tint-sheets':
        return (
          <ArchitecturalProductPage
            onAddCustomSheetToCart={handleAddCustomSheetToCart}
            onNavigate={handleNavigate}
            currentCountry={currentCountry}
            shippingProtection={shippingProtection}
            onToggleShippingProtection={setShippingProtection}
          />
        );
      case '/pages/contact':
        return <ContactPage onNavigate={handleNavigate} />;
      case '/track':
        return <TrackOrderPage onNavigate={handleNavigate} />;
      case '/cart':
        return (
          <CartPage
            cartItems={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onProceedCheckout={() => setIsCheckoutModalOpen(true)}
            onNavigate={handleNavigate}
            currentCountry={currentCountry}
            shippingProtection={shippingProtection}
            onToggleShippingProtection={setShippingProtection}
          />
        );
      case '/checkout':
        return (
          <CheckoutPage
            cartItems={cartItems}
            currentCountry={currentCountry}
            shippingProtection={shippingProtection}
            onToggleShippingProtection={setShippingProtection}
            onClearCart={handleClearCart}
            onNavigate={handleNavigate}
          />
        );

      case '/policies/refund-policy':
      case '/policies/privacy-policy':
      case '/policies/terms-of-service':
      case '/policies/contact-information':
        return (
          <PolicyPage
            currentRoute={currentRoute}
            onNavigate={handleNavigate}
          />
        );
      default:
        return (
          <HomePage
            onNavigate={handleNavigate}
            currentCountry={currentCountry}
          />
        );
    }
  };

  if (currentRoute === '/admin') {
    return <AdminPage onNavigate={handleNavigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col font-body bg-white text-[#121212] selection:bg-neutral-900 selection:text-white">
      {/* Header */}
      <Header
        currentRoute={currentRoute}
        onNavigate={handleNavigate}
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenCountryModal={() => setIsCountryModalOpen(true)}
        onOpenSearchModal={() => setIsSearchModalOpen(true)}
        currentCountry={currentCountry}
      />

      {/* Main View Area */}
      <main className="flex-1">
        {renderPage()}
      </main>

      {/* Footer */}
      <Footer
        onNavigate={handleNavigate}
        onOpenCountryModal={() => setIsCountryModalOpen(true)}
        currentCountry={currentCountry}
      />

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutModalOpen(true);
        }}
        currentCountry={currentCountry}
        shippingProtection={shippingProtection}
        onToggleShippingProtection={setShippingProtection}
      />

      {/* Country / Currency Modal */}
      <CountryModal
        isOpen={isCountryModalOpen}
        onClose={() => setIsCountryModalOpen(false)}
        currentCountry={currentCountry}
        onSelectCountry={setCurrentCountry}
      />

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onNavigate={handleNavigate}
        currentCountry={currentCountry}
      />

      {/* Interactive In-Page Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        cartItems={cartItems}
        currentCountry={currentCountry}
        shippingProtection={shippingProtection}
        onToggleShippingProtection={setShippingProtection}
        onClearCart={handleClearCart}
        onOrderSuccess={(orderData) => {
          setOrderDetails(orderData);
          try {
            if (orderData.orderNumber) {
              localStorage.setItem('auratint_last_tracking_ref', orderData.orderNumber);
            }
          } catch {
            // ignore
          }
        }}
        onTrackOrder={handleTrackOrder}
      />

      {/* Checkout Success Confirmation Modal */}
      <CheckoutSuccessModal
        isOpen={isCheckoutSuccessOpen}
        onClose={() => setIsCheckoutSuccessOpen(false)}
        cartItems={cartItems}
        currentCountry={currentCountry}
        shippingProtection={shippingProtection}
        orderDetails={orderDetails}
        onClearCart={handleClearCart}
        onTrackOrder={handleTrackOrder}
      />
    </div>
  );
}
