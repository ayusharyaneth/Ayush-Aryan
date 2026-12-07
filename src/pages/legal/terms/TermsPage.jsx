import React from 'react';
import LegalPage from '../LegalPage';
import { legalDocuments } from '../../../data/legalData';

export default function TermsPage(props) {
  return <LegalPage doc={legalDocuments.terms} {...props} />;
}
