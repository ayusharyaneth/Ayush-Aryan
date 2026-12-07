import React from 'react';
import LegalPage from '../LegalPage';
import { legalDocuments } from '../../../data/legalData';

export default function CookiesPage(props) {
  return <LegalPage doc={legalDocuments.cookies} {...props} />;
}
