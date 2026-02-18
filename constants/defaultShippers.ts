
// Types
export interface Shipper {
    id: string;
    name: string;
    company: string;
    address: string;
    address2?: string;
    address3?: string;
    city: string;
    district?: string;
    stateProvince?: string;
    country: string;
    postalcode?: string;
    countrycode?: string;
    email?: string;
    phone: string;
    phonecode: string;
}


const siamMaxShipper: Shipper = {
    id: '6724c38042093f0a19d2499f',
    name: 'SIAM MAX LOGISTICS CO.,LTD',
    company: 'SIAM MAX LOGISTICS CO., LTD',
    address: 'C/O SIAM MAX LOGISTICS CO.,LTD',
    address2: '566 MOO. 1 THASAILUAT',
    address3: '',
    city: 'MAESOT',
    district: '',
    stateProvince: 'TAK',
    country: 'THAILAND',
    postalcode: '63110',
    countrycode: 'TH',
    email: '',
    phone: '0899617262',
    phonecode: '66'
}
const siamMoeiShipper: Shipper = {
    id: '6724c38042093f0a19d2499f',
    name: 'SIAM MOEI CO.,LTD',
    company: 'SIAM MOEI CO.,LTD',
    address: 'C/O SIAM MOEI CO.,LTD',
    address2: '2456 MOO.1 THASAILUAD',
    address3: '',
    city: 'MAESOT',
    district: '',
    stateProvince: 'TAK',
    country: 'THAILAND',
    postalcode: '63110',
    countrycode: 'TH',
    email: '',
    phone: '0862094944',
    phonecode: '66'
}
const tharathornShipper: Shipper = {
    id: '6724c38042093f0a19d2499f',
    name: 'THARATHORN-WORAWUT LIMITED PARTNERSHIP',
    company: 'THARATHORN-WORAWUT LIMITED PARTNERSHIP',
    address: 'C/O THARATHORN-WORAWUT LIMITED PARTNERSHIP',
    address2: '2456 MOO.1 THASAILUAD',
    address3: '',
    city: 'MAESOT',
    district: '',
    stateProvince: 'TAK',
    country: 'THAILAND',
    postalcode: '63110',
    countrycode: 'TH',
    email: '',
    phone: '0872101726',
    phonecode: '66'
}




export {
    siamMaxShipper,
    siamMoeiShipper,
    tharathornShipper
};
