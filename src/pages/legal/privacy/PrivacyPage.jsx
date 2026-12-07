import React from 'react';
import LegalPage from '../LegalPage';
import { legalDocuments } from '../../../data/legalData';

export default function PrivacyPage(props) {
  return <LegalPage doc={legalDocuments.privacy} {...props} />;
}
