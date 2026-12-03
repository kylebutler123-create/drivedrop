import {useCallback} from 'react';
import {router, useFocusEffect} from 'expo-router';
import {ActivityIndicator, Text, View} from 'react-native';
import {useSession} from '../../lib/session';
import {IS_QA_ENVIRONMENT} from '../../lib/links';
import {Action, Card, Notice, Screen, TestEnvironmentNotice, styles} from '../../components/ui';
const label = (value: string) => value.toLowerCase().replaceAll('_', ' ');
export default function Home() {
  const {data, refreshing, error, refresh} = useSession();
  useFocusEffect(useCallback(() => {void refresh();}, [refresh]));
  const open = (path: string) => router.push({pathname: '/web', params: {path}});
  return <Screen refreshing={refreshing} onRefresh={() => void refresh()}>
    <Notice text={error}/>
    {!data ? <><ActivityIndicator/><Action title="Try again" onPress={() => void refresh()}/></> : <>
      <View style={styles.hero}><Text style={[styles.eyebrow, {color: '#ffae77'}]}>YOUR MOVEAMOTOR</Text><Text style={[styles.heading, {color: 'white'}]}>Hello, {data.user.name.split(' ')[0]}</Text><Text style={[styles.body, {color: '#dce6f5'}]}>Your transport, all in one place.</Text></View>
      <TestEnvironmentNotice/>
      {data.user.workRestricted && <Notice text="Your account is restricted from new work. You can still manage existing deliveries."/>}
      {(!IS_QA_ENVIRONMENT || data.user.role !== 'CUSTOMER') && <Action title={data.user.role === 'CUSTOMER' ? 'Request vehicle transport' : 'Find available jobs'} onPress={() => open(data.user.role === 'CUSTOMER' ? '/get-quotes' : '/transporter')}/>}
      <Action title="Your quotes" secondary onPress={() => open(data.user.role === 'CUSTOMER' ? '/customer?view=quotes' : '/transporter?view=quotes')}/>
      <Action title="Messages" secondary onPress={() => open('/messages')}/>
      <Text style={styles.title}>Active deliveries</Text>
      {!data.bookings.length && <Card><Text style={styles.body}>No active deliveries yet.</Text><Text style={styles.muted}>Your confirmed bookings will appear here.</Text></Card>}
      {data.bookings.map(booking => <Card key={booking.id}><Text style={styles.eyebrow}>{booking.status === 'DELIVERED' ? 'Awaiting your confirmation' : label(booking.status)}</Text><Text style={styles.title}>{booking.job.vehicleMake} {booking.job.vehicleModel}</Text><Text style={styles.body}>{booking.job.collection}{'\n'}↓{'\n'}{booking.job.delivery}</Text><Text style={styles.muted}>Collection: {new Date(booking.job.collectionDate).toLocaleDateString('en-GB', {timeZone: 'Europe/London'})}</Text><Action title="View delivery" secondary onPress={() => router.push({pathname: '/delivery/[id]', params: {id: booking.id}})}/></Card>)}
      <Action title="All deliveries and history" secondary onPress={() => open(data.user.role === 'CUSTOMER' ? '/customer?view=bookings' : '/transporter?view=deliveries')}/>
      <Text style={styles.muted}>Updated {new Date(data.fetchedAt).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}. Pull down to refresh.</Text>
    </>}
  </Screen>;
}
