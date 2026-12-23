import '@testing-library/jest-dom/vitest';
import type { ReactElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_OPPORTUNITIES } from '../shared/fixtures/opportunities';
import { YojanaMitraChatbot } from '../client/src/components/chatbot/YojanaMitraChatbot';
import { Navbar } from '../client/src/components/layout/Navbar';
import { SUPPORTED_LANGUAGES } from '../client/src/constants/languages';
import i18n from '../client/src/locales/i18n';
import { LoginPage } from '../client/src/pages/auth/AuthPages';
import { EligibilityCheckerPage } from '../client/src/pages/public/EligibilityCheckerPage';
import { HomePage } from '../client/src/pages/public/HomePage';
import { store } from '../client/src/store';
import { setOpportunities } from '../client/src/store/opportunitiesSlice';

function renderWithProviders(ui: ReactElement) {
  return render(
    <Provider store={store}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>{ui}</MemoryRouter>
      </I18nextProvider>
    </Provider>,
  );
}

describe('Yojana Mitra React UI', () => {
  beforeEach(() => {
    store.dispatch(setOpportunities({ items: DEMO_OPPORTUNITIES, dataSource: 'demo_fixtures' }));
  });

  it('renders HomePage hero headline, categories, and catalog cards', () => {
    renderWithProviders(<HomePage />);
    expect(
      screen.getByText(/Discover Government Opportunities Made for You/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Browse by Category/i)).toBeInTheDocument();
    expect(screen.getAllByText(/PM-KISAN Samman Nidhi/i).length).toBeGreaterThan(0);
  });

  it('toggles dark mode and supports 25 Indian languages from Navbar', () => {
    renderWithProviders(<Navbar />);
    const themeBtn = screen.getAllByRole('button', { name: /Toggle dark mode/i })[0];
    fireEvent.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const langSelect = screen.getByRole('combobox', { name: /Language selector/i }) as HTMLSelectElement;
    expect(SUPPORTED_LANGUAGES.length).toBe(25);
    expect(langSelect.options.length).toBe(25);

    fireEvent.change(langSelect, { target: { value: 'hi' } });
    expect(screen.getByText('योजनाएं')).toBeInTheDocument();

    fireEvent.change(langSelect, { target: { value: 'mr' } });
    expect(screen.getByText('योजना')).toBeInTheDocument();

    fireEvent.change(langSelect, { target: { value: 'en' } });
    fireEvent.click(themeBtn);
  });

  it('evaluates eligibility deterministically on EligibilityCheckerPage', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('Offline unit test fallback'));
    renderWithProviders(<EligibilityCheckerPage />);
    const submitBtn = screen.getByRole('button', { name: /Find Eligible Opportunities/i });
    fireEvent.click(submitBtn);
    expect(await screen.findByText(/UP Post-Matric Scholarship/i)).toBeInTheDocument();
    fetchSpy.mockRestore();
  });

  it('supports Email, Phone OTP, and Google auth options on LoginPage', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Email & Password/i })).toBeInTheDocument();
    const phoneTab = screen.getByRole('button', { name: /Phone OTP/i });
    fireEvent.click(phoneTab);
    expect(screen.getByPlaceholderText(/9876543210/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send OTP/i })).toBeInTheDocument();
  });

  it('opens Yojana Mitra AI floating chat window and displays suggested questions', () => {
    renderWithProviders(<YojanaMitraChatbot />);
    const openBtn = screen.getByRole('button', { name: /Open Yojana Mitra AI Assistant/i });
    fireEvent.click(openBtn);
    expect(screen.getByLabelText(/Yojana Mitra AI Chat Window/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Mere liye kaun si government scheme available hai/i),
    ).toBeInTheDocument();
  });
});
