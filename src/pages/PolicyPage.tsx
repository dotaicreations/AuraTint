import React from 'react';
import { PageRoute } from '../types';
import { policiesData } from '../data/siteData';

interface PolicyPageProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
}

export const PolicyPage: React.FC<PolicyPageProps> = ({ currentRoute, onNavigate }) => {
  let policy = policiesData.refundPolicy;

  if (currentRoute === '/policies/privacy-policy') {
    policy = policiesData.privacyPolicy;
  } else if (currentRoute === '/policies/terms-of-service') {
    policy = policiesData.termsOfService;
  } else if (currentRoute === '/policies/contact-information') {
    policy = policiesData.contactInformation;
  }

  const navItems: { label: string; route: PageRoute }[] = [
    { label: 'Refund Policy', route: '/policies/refund-policy' },
    { label: 'Privacy Policy', route: '/policies/privacy-policy' },
    { label: 'Terms of Service', route: '/policies/terms-of-service' },
    { label: 'Contact Information', route: '/policies/contact-information' }
  ];

  return (
    <div className="bg-white min-h-[75vh] py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation tabs between policies */}
        <div className="flex flex-wrap gap-2 pb-8 border-b border-neutral-200 mb-10">
          {navItems.map((item) => (
            <button
              key={item.route}
              onClick={() => {
                onNavigate(item.route);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors cursor-pointer ${
                currentRoute === item.route
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Policy Header */}
        <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 mb-8">
          {policy.title}
        </h1>

        {/* Policy Text Body */}
        <div className="prose prose-neutral max-w-none text-sm leading-relaxed text-neutral-700 whitespace-pre-line space-y-4">
          {policy.content}
        </div>
      </div>
    </div>
  );
};
