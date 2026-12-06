/**
 * @format
 */

import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: any) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const getNodeText = (node: any): string => {
  if (!node) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join('');
  const children = node.children ?? node.props?.children;
  if (children) return getNodeText(children);
  return '';
};

test('renders welcome screen with Student Login and Faculty Login options and opens login page on click', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });

  const welcomeText = getNodeText(renderer!.toJSON());
  expect(welcomeText).toContain('LearnPath AI');
  expect(welcomeText).toContain('AI-Powered Adaptive Learning');
  expect(welcomeText).not.toContain('Siddhartha');
  expect(welcomeText).not.toContain('VRSEC');
  expect(welcomeText).toContain('Student Login');
  expect(welcomeText).toContain('Faculty Login');
  // Cluttered extra portal/feature cards removed from initial landing screen
  expect(welcomeText).not.toContain('Adaptive Quizzes');
  expect(welcomeText).not.toContain('Dynamic Paths');

  const root = renderer!.root;
  const facultyBtn = root.findAll(
    (node) => typeof node.props?.onPress === 'function' && getNodeText(node).includes('Faculty Login')
  )[0];
  expect(facultyBtn).toBeDefined();

  await act(async () => {
    facultyBtn.props.onPress();
  });

  const authText = getNodeText(renderer!.toJSON());
  expect(authText).toContain('Faculty Sign In');
  expect(authText).toContain('Faculty Email Address');
  expect(authText).not.toContain('Siddhartha Academy');
  expect(authText).not.toContain('@siddhartha.ac.in');
  expect(authText).toContain('Back');

  await act(async () => {
    renderer!.unmount();
  });
});
