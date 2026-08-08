import React from 'react';
import type { TableData } from './shared';
import FlightWidget from './FlightWidget';
import AccommodationWidget from './AccommodationWidget';
import TrainWidget from './TrainWidget';
import BusWidget from './BusWidget';
import CabWidget from './CabWidget';
import CarRentalWidget from './CarRentalWidget';
import AttractionWidget from './AttractionWidget';
import ConceptualPlanWidget from './ConceptualPlanWidget';
import ItineraryWidget from './ItineraryWidget';
import ReplanningWidget from './ReplanningWidget';
import WeatherWidget from './WeatherWidget';
import PackingWidget from './PackingWidget';
import BookingWidget from './BookingWidget';
import ProfileWidget from './ProfileWidget';
import BudgetWidget from './BudgetWidget';
import NotificationWidget from './NotificationWidget';
import GenericTableWidget from './GenericTableWidget';

// ─── Widget Type Detection ────────────────────────────────────────────────────

export function detectWidgetType(headers: string[]): string {
    const join = headers.map(s => s.toLowerCase()).join('|');

    if (join.includes('flight') || join.includes('airline') || join.includes('departure / arrival')) return 'flight';
    if (join.includes('property name') || join.includes('star rating') || join.includes('price / night')) return 'accommodation';
    if (join.includes('train') || (join.includes('route') && join.includes('departure') && join.includes('arrival') && join.includes('duration'))) return 'train';
    if (join.includes('operator') && join.includes('route') && join.includes('departure')) return 'bus';
    if (join.includes('provider / service') || join.includes('pickup')) return 'cab';
    if (join.includes('vehicle class') || join.includes('transmission')) return 'car_rental';
    if (join.includes('attraction') || join.includes('opening hours') || join.includes('avg. rating')) return 'attraction';
    if (join.includes('stop #') || join.includes('recommended stay') || join.includes('inter-city transit')) return 'conceptual_plan';
    if (join.includes('day/time') && join.includes('activity') && join.includes('location') && join.includes('notes')) return 'itinerary';
    if (join.includes('original activity') || join.includes('adjustment reason')) return 'replanning';
    if (join.includes('precipitation') || join.includes('risk') || (join.includes('role') && join.includes('max temp'))) return 'weather';
    if (join.includes('category') && join.includes('item') && join.includes('qty') && join.includes('day relevance')) return 'packing';
    if (join.includes('booking item') || (join.includes('status') && join.includes('details') && headers.length === 3)) return 'booking';
    if (join.includes('preference category')) return 'profile';
    if (join.includes('category') && join.includes('cost') && join.includes('status')) return 'budget';
    if (join.includes('alert type') || (join.includes('severity') && join.includes('recommended action'))) return 'notification';

    return 'generic';
}

// ─── Smart Widget Router ──────────────────────────────────────────────────────

export default function SmartWidget({ tableData }: { tableData: TableData }) {
    const type = detectWidgetType(tableData.headers);

    switch (type) {
        case 'flight':          return <FlightWidget rows={tableData.rows} />;
        case 'accommodation':   return <AccommodationWidget rows={tableData.rows} />;
        case 'train':           return <TrainWidget rows={tableData.rows} />;
        case 'bus':             return <BusWidget rows={tableData.rows} />;
        case 'cab':             return <CabWidget rows={tableData.rows} />;
        case 'car_rental':      return <CarRentalWidget rows={tableData.rows} />;
        case 'attraction':      return <AttractionWidget rows={tableData.rows} />;
        case 'conceptual_plan': return <ConceptualPlanWidget rows={tableData.rows} />;
        case 'itinerary':       return <ItineraryWidget rows={tableData.rows} />;
        case 'replanning':      return <ReplanningWidget rows={tableData.rows} />;
        case 'weather':         return <WeatherWidget rows={tableData.rows} />;
        case 'packing':         return <PackingWidget rows={tableData.rows} />;
        case 'booking':         return <BookingWidget rows={tableData.rows} />;
        case 'profile':         return <ProfileWidget rows={tableData.rows} />;
        case 'budget':          return <BudgetWidget rows={tableData.rows} />;
        case 'notification':    return <NotificationWidget rows={tableData.rows} />;
        default:                return <GenericTableWidget tableData={tableData} />;
    }
}
