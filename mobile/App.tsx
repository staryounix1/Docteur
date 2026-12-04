import React, { useEffect } from 'react';
import { BackHandler, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from './src/store';
import { Loading } from './src/components';
import { PatientHomeScreen } from './src/screens/patientHome';
import { BookingScreen } from './src/screens/booking';
import { MedicalRecordScreen } from './src/screens/record';
import { PrescriptionsScreen } from './src/screens/prescriptions';
import { LabsScreen } from './src/screens/labs';
import { DoctorHomeScreen } from './src/screens/doctorHome';
import { ConsultationScreen } from './src/screens/consultation';
import { FinanceScreen } from './src/screens/finance';
import { ReceptionScreen } from './src/screens/reception';
import { FollowUpScreen } from './src/screens/followup';
import { SecurityScreen } from './src/screens/security';
import { LoginScreen } from './src/screens/login';
import { CodeEntryScreen } from './src/screens/codeEntry';

function Router() {
  const { route, ready, back, dark, pal } = useStore();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [back]);

  if (!ready) return <Loading label="جارٍ تحميل الملف الطبي..." />;

  const screens: Record<string, React.ComponentType> = {
    'patient-home': PatientHomeScreen,
    booking: BookingScreen,
    record: MedicalRecordScreen,
    prescriptions: PrescriptionsScreen,
    labs: LabsScreen,
    'doctor-home': DoctorHomeScreen,
    consultation: ConsultationScreen,
    finance: FinanceScreen,
    reception: ReceptionScreen,
    followup: FollowUpScreen,
    security: SecurityScreen,
    login: LoginScreen,
    'code-entry': CodeEntryScreen,
  };

  const Current = screens[route.screen] ?? PatientHomeScreen;
  return (
    <>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} backgroundColor={pal.bg} />
      <Current />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Router />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
