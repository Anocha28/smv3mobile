import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { 
    Alert, Badge, Box, Button, Divider, Flex, Image, Input, Modal, ModalBody, 
    ModalCloseButton, ModalContent, ModalHeader, ModalOverlay, 
    SimpleGrid, Spacer, Spinner, Stack, Switch, Text, useColorMode, useToast,
    Progress,
} from '@chakra-ui/react'
import { deleteCombinedShipment, getSavedShipmentDetail, resetDeleteCombined, shipShipment } from '../../services/shipmentSlice'
import { useNavigate, useParams } from 'react-router-dom'
import { MyAlert, MyHelmet, MySpinner } from '../../components'
import DocumentsComponent from '../../components/shipmentComponents/DocumentsComponent'
import PaymentComponent from '../../components/shipmentComponents/PaymentComponent'
import TimelineComponent from '../../components/shipmentComponents/TimelineComponent'
import AddressDisplayComponent from '../../components/shipmentComponents/AddressDisplayComponent'
import SMDataDisplayComponent from '../../components/shipmentComponents/SMDataDisplayComponent'
import ReturnedAndNoteComponent from '../../components/shipmentComponents/ReturndAndNotesComponent'
import ShipmentDataDisplayComponent from '../../components/shipmentComponents/ShipmentDataDisplayComponent'
import ShipmentImageComponent from '../../components/shipmentComponents/ShipmentImageComponent'
import { FaCaretRight, FaCopy } from 'react-icons/fa'
import { checkShippingData, resetShip } from '../../services/shipmentSlice'
import DHlInvoiceComponent from '../../components/shipmentComponents/DHLInvoiceComponent'
import POAFileComponent from '../../components/shipmentComponents/POAFileComponent'
import { toJpeg } from 'html-to-image'
import printJS from 'print-js'
import MoreFileListComponent from '../../components/shipmentComponents/MoreFileListComponent'
import { userCheckPoint } from './shipmentFunctions'
import ShipmentUpdateMenu from '../../components/shipmentComponents/ShipmentUpdateMenu'
import DutyAndFeesComponent from '../../components/shipmentComponents/DutyAndFeesComponent'

// Constants
const COURIER_TYPES = {
    DHL: 'DHL',
    THP: ['AIR', 'SURFACE', 'EMS'],
    DMS: 'DMS'
}

const ShipmentSavedDetailScreen = () => {
    // Hooks and Refs
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const toast = useToast()
    const { id } = useParams()
    const dhlInvoiceRef = useRef(null)
    const canadaPoaRef = useRef(null)
    //const shipDateRef = useRef(null)

    // State
    const [viewShip, setViewShip] = useState(false)
    const [paymentList, setPaymentList] = useState([])
    const [moreFileList, setMoreFileList] = useState([])
    const [progress, setProgress] = useState(0)

    //printing
    const [ printLoading, setPrintLoading ] = useState(false)
    const [ printError, setPrintError ] = useState(null)
    
    // Shipment Data State
    const [shipmentData, setShipmentData] = useState({
        shipDate: '',
        shipmentDescription: '',
        shipperVat: '',
        receiverVat: '',
        testShip: false,
        noDhlApi: false,
        reasonOfExport: 'Personal, Not for Resale',
        dutyAndTaxAcct: 'Receiver Will Pay'
    })

    // File States
    const [files, setFiles] = useState({
        invFile: '',
        poaFile: '',
        ready: false,
        processing: false
    })

    // UI State
    const [uiState, setUiState] = useState({
        helmet: 'SMV3',
        loading: false
    })

    // Selectors
    const { 
        detailSavedLoading, detailSavedError, detailSavedSuccess, 
        detailSavedMessage, detailSavedShipment: dsm 
    } = useSelector(state => state.shipment.detailSaved)

    console.log(dsm)
    
    const { 
        checkDataLoading, checkDataError, checkDataSuccess, 
        checkDataMessage, checkDataData 
    } = useSelector(state => state.shipment.checkData)
    
    const { 
        shipLoading, shipError, shipSuccess, 
        shipMessage, shipData 
    } = useSelector(state => state.shipment.ship)

    const { 
        deleteCombinedLoading, deleteCombinedError, deleteCombinedSuccess, 
        deleteCombinedMessage
    } = useSelector(state => state.shipment.deleteCombined)

    // Theme
    const { colorMode } = useColorMode()
    const spacing = '20px'
    const bdColor = colorMode === 'light' ? 'gray.400' : 'gray.600'  
    const bgColor = colorMode === 'light' ? 'pink.200' : 'pink.700'
    const bgShip = colorMode === 'light' ? 'gray.200' : 'gray.600'
    const subBgColor = colorMode === 'light' ? 'gray.100' : 'gray.700'
    const smColor = '#5C7374'

    // Courier specific styles
    const courierStyles = useMemo(() => ({
        DHL: colorMode === 'dark' ? 'yellow.800' : 'yellow.300',
        THP: colorMode === 'dark' ? 'blue.800' : 'blue.300',
        DMS: colorMode === 'dark' ? 'pink.800' : 'pink.300'
    }), [colorMode])

    // Get current courier style
    const getCourierStyle = (courier) => {
        if (courier === COURIER_TYPES.DHL) return courierStyles.DHL
        if (COURIER_TYPES.THP.includes(courier)) return courierStyles.THP
        return courierStyles.DMS
    }

    // Effects
    useEffect(() => {
        dispatch(getSavedShipmentDetail(id))        
    }, [dispatch, id])

    useEffect(() => {
        if (detailSavedSuccess && dsm) {
            setUiState(prev => ({
                ...prev,
                helmet: `${dsm.shipmentId}-${dsm.courier}-${dsm.receiverAddressDetail?.name || ''}`
            }))
        }
    }, [detailSavedSuccess, dsm])

    useEffect(() => {
        if (shipSuccess && shipData) {
            handleShipSuccess()
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shipSuccess, shipData])

    useEffect(() => {
        if (deleteCombinedSuccess) {
            toast({ 
                description: 'Combined shipment deleted successfully',
                status: 'success'
            })
            navigate(`${userCheckPoint.userRoute()}/shipment/saved`)
            dispatch(resetDeleteCombined())
        }
    }, [deleteCombinedSuccess, dispatch, navigate, toast])


    // Handlers
    const handleShipSuccess = useCallback(() => {
        try {
            if (shipData.content.includes('dpost')) {
                openLabel()
            }
            if (shipData.content.includes('utfs')) {                
                printLabel()
            }
        } catch (error) {
            toast({
                title: 'Shipment Success Error',
                description: error.message,
                status: 'error',
                duration: 5000,
                isClosable: true
            })
        } finally {
            resetShipmentState()
            toast({ 
                description: 'Shipment processed successfully',
                status: 'success'
            })
            dispatch(resetShip())
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shipData, dispatch, toast])

    const printLabel = useCallback(async () => {
        setPrintLoading(true);
        setPrintError(null);
        try {            
            const res = await fetch(shipData.content);
            if (!res.ok) {
                throw new Error(`Failed to fetch label: ${res.status} ${res.statusText}`);
            }
            const blob = await res.blob();
            const blobURL = URL.createObjectURL(blob);
            printJS(blobURL);
        } catch (error) {
            console.error('Print error:', error);
            setPrintError(error.message || 'Printing label error.');
            toast({
                title: 'Print Error',
                description: error.message || 'Failed to print label',
                status: 'error',
                duration: 5000,
                isClosable: true
            });
        } finally {
            setPrintLoading(false);
        }
    }, [shipData, toast]);

    const openLabel = useCallback(() => {
        Object.assign(document.createElement('a'), {
            target: '_blank',
            rel: 'noopener noreferrer',
            href: shipData.content,
        }).click()
    }, [shipData])

    const resetShipmentState = () => {
        setShipmentData({
            shipDate: '',
            shipmentDescription: '',
            shipperVat: '',
            receiverVat: '',
            testShip: false,
            noDhlApi: false
        })
        setFiles({
            invFile: '',
            poaFile: '',
            ready: false,
            processing: false
        })
        setViewShip(false)
        setProgress(0)
    }

    const openShip = () => {
        if (dsm.courier === COURIER_TYPES.DHL) {
            setShipmentData(prev => ({
                ...prev,
                shipDate: new Date().toISOString().substring(0, 10),
                shipmentDescription: dsm.packageType === 'Package' 
                    ? dsm.shipmentItemList[0]?.name || 'Package'
                    : 'DOCUMENT',
                dutyAndTaxAcct: (dsm.incoterm || 'DAP') === 'DDP' ? 'Shipper Will Pay' : 'Receiver Will Pay',
                reasonOfExport: dsm.reasonOfExport || 'Personal, Not for Resale'
            }))
            
            if (dsm.packageType === 'Package' && dsm.shipmentItemList.length === 0) {
                toast({
                    description: 'Package cannot be sent without any items.',
                    status: 'warning',
                    duration: 3000
                })
                return
            }
            
            dispatch(checkShippingData(id))
            processInvFile(dsm.receiverAddressDetail.countrycode)
        }
        setViewShip(true)
    }

    const closeShip = () => {
        resetShipmentState()
        dispatch(resetShip())
    }

    const delay = useCallback((seconds) => {
        return new Promise(resolve => setTimeout(resolve, seconds * 1000))
    }, [])

    const processInvFile = async (countrycode) => {
        setFiles(prev => ({ ...prev, processing: true, ready: false }))
        setProgress(0)
        
        try {
            // Simulate progress
            const progressInterval = setInterval(() => {
                setProgress(prev => {
                    const newProgress = prev + 10
                    if (newProgress >= 90) clearInterval(progressInterval)
                    return newProgress
                })
            }, 300)

            await delay(3)
            
            if (!dhlInvoiceRef.current) {
                throw new Error('Invoice reference element not found')
            }

            const invf = await toJpeg(dhlInvoiceRef.current, { 
                cacheBust: true,
                skipFonts: true,
                quality: 0.95
            })

            let poaf = ''
            if (countrycode === 'CA') {
                if (!canadaPoaRef.current) {
                    throw new Error('POA reference element not found')
                }

                poaf = await toJpeg(canadaPoaRef.current, { 
                    cacheBust: true,
                    skipFonts: true,
                    quality: 0.95
                })
            }

            setFiles({
                invFile: invf,
                poaFile: poaf,
                ready: true,
                processing: false
            })
            setProgress(100)
        } catch (error) {
            console.error('Error generating files:', error)
            toast({
                title: 'File Generation Error',
                description: error.message,
                status: 'error',
                duration: 5000,
                isClosable: true
            })
            setFiles(prev => ({ ...prev, ready: false, processing: false }))
            setProgress(0)
        }
    }

    const validateShipmentData = () => {
        if (dsm.courier === COURIER_TYPES.DHL) {
            if (!shipmentData.shipDate) {
                toast({
                    description: 'Ship date is required',
                    status: 'warning',
                    duration: 3000
                })
                return false
            }

            if (!shipmentData.shipmentDescription) {
                toast({
                    description: 'Shipment description is required',
                    status: 'warning',
                    duration: 3000
                })
                return false
            }

            if (!shipmentData.noDhlApi && !files.ready) {
                toast({
                    description: 'Invoice files are not ready yet',
                    status: 'warning',
                    duration: 3000
                })
                return false
            }
        }

        return true
    }

    const handleShipDHL = async () => {
        if (!validateShipmentData()) return
        
        try {
            const mFileList = moreFileList.map((x) => x.file)
            const bodyData = {
                shipDate: shipmentData.shipDate,
                shipmentDescription: shipmentData.shipmentDescription,
                shipperVat: shipmentData.shipperVat,
                receiverVat: shipmentData.receiverVat,
                noDhlApi: shipmentData.noDhlApi,
                testShip: shipmentData.testShip,
                reasonOfExport: shipmentData.reasonOfExport,
                dutyAndTaxAcct: shipmentData.dutyAndTaxAcct,
                poaFile: files.poaFile,
                invoiceFile: files.invFile,
                moreFileList: mFileList,
            }

            dispatch(shipShipment({ id, shipData: bodyData }))
        } catch (error) {
            toast({
                title: 'Shipping Error',
                description: error.message,
                status: 'error',
                duration: 5000,
                isClosable: true
            })
        }
    }

    const handleShipTHP = () => {
        if (!validateShipmentData()) return
        dispatch(shipShipment({ id, shipData: null }))
    }

    const handleShipDMS = () => {
        if (!validateShipmentData()) return
        dispatch(shipShipment({ id, shipData: null }))
    }

    const handleInputChange = (field, value) => {
        setShipmentData(prev => ({ ...prev, [field]: value }))
    }

    const handleToggle = (field) => {
        setShipmentData(prev => ({ ...prev, [field]: !prev[field] }))
    }

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text)
            .then(() => {
                toast({
                    description: 'Copied to clipboard',
                    status: 'success',
                    duration: 2000
                })
            })
            .catch((err) => {
                console.error('Error copying text: ', err)
                toast({
                    description: 'Failed to copy',
                    status: 'error',
                    duration: 2000
                })
            })
    }

    // Render
    return (
        <Box maxW='1300px' mb={'100px'}>           
            <MyHelmet title={uiState.helmet} />
            
            {/* Header Section */}
            <Box display={'flex'} alignItems={'center'} gap={3} mb={4}>
                {dsm && dsm.shipmentId && (
                    <>
                        <Text 
                            fontSize={{base:'1.2rem', sm: '1.6rem', lg: '2rem'}} 
                            bg={getCourierStyle(dsm.courier)}
                            px={3} 
                            borderRightRadius={50}
                        >
                            {dsm.shipmentId}
                        </Text>
                        <Spacer />
                        {userCheckPoint.onlyStaff() && (
                            <ShipmentUpdateMenu
                                shipmentId={dsm._id}
                                shipmentTimeline={dsm.shipmentTimeline}
                            />
                        )}
                    </>
                )}

                {userCheckPoint.onlyAdmin() && dsm?.isCombineShipment && (
                    <Button
                        colorScheme="red"
                        isLoading={deleteCombinedLoading}
                        borderRadius={2}
                        variant={'outline'}
                        size={{base:'sm', md:'md'}}
                        onClick={() => {
                            if (window.confirm('Are you sure you want to delete this combined shipment? This will restore the original shipments.')) {
                                dispatch(deleteCombinedShipment(dsm._id))
                            }
                        }}
                    >
                        DELETE COMBINED
                    </Button>
                )}


                {userCheckPoint.onlyStaff() && (
                    <Button
                        colorScheme="blue"
                        borderRadius={2}
                        variant={'outline'}
                        size={{base:'sm', md:'md'}}
                        onClick={() => navigate(`${userCheckPoint.userRoute()}/shipment/saved/update/${id}`)}
                    >
                        UPDATE
                    </Button>
                )}
                
                {userCheckPoint.onlyStaff() && (
                    <Button
                        colorScheme="red"
                        isLoading={shipLoading}
                        borderRadius={2}
                        disabled={!dsm}
                        variant={'outline'}
                        size={{base:'sm', md:'md'}}
                        onClick={() => {
                            if (dsm.shipmentTimeline.shipped !== undefined) {
                                toast({
                                    description: 'Already shipped',
                                    status: 'warning',
                                    duration: 3000
                                })
                                return
                            }
                            
                            if (dsm.courier === COURIER_TYPES.DHL) {
                                
                                openShip()
                            } else if (COURIER_TYPES.THP.includes(dsm.courier)) {
                                handleShipTHP()
                            } else {
                                handleShipDMS()
                            }
                        }}
                    >
                        SHIP
                    </Button>
                )}
            </Box>

            {
                userCheckPoint.onlyStaff() && 
                dsm && 
                dsm.dutyAndFees && 
                dsm.dutyAndFees?.grandTotal > 100 &&
            (
                <Box className='blinking' fontWeight={800} letterSpacing={'2px'} fontSize={'xl'}>
                    <MyAlert message='CUSTOM DUTY MORE THAN $100 !' small={true} />
                </Box>
            )}

            {/* Loading and Error States */}
            {(detailSavedLoading || shipLoading || deleteCombinedLoading) && <MySpinner />}
            {detailSavedError && <MyAlert message={detailSavedMessage} />}
            {shipError && <MyAlert message={shipMessage} />}
            {deleteCombinedError && <MyAlert message={deleteCombinedMessage} />}


            {printLoading && <MySpinner />}
            {printError && <MyAlert message={printError} />}

            {/* Main Content */}
            {detailSavedSuccess && dsm && (
                <Box>  
                    {dsm.isCombineShipment && dsm.combineShipmentList?.length > 0 && (
                        <Box mb={spacing}>
                            <Text fontSize="lg" fontWeight="bold" mb={2} color={colorMode === 'dark' ? 'gray.200' : 'gray.800'}>Combined Shipments</Text>
                            <Box p={2} border='1px' borderColor={bdColor} bg={subBgColor}>
                                {/* Header */}
                                <Flex borderBottom="1px" borderColor={bdColor} fontWeight="bold" p={1} fontSize="sm">
                                    <Text w="100px">Shipment ID</Text>
                                    <Text w="100px">Courier</Text>
                                    <Text flex={1}>Receiver</Text>
                                    <Text w="100px" textAlign="right">Weight</Text>
                                    <Text w="80px" textAlign="right">Boxes</Text>
                                    <Text w="120px" textAlign="right">Amount</Text>
                                </Flex>
                                {/* List */}
                                {dsm.combineShipmentList.map(item => (
                                    <Flex key={item.shipmentId} borderBottom="1px" borderColor={bdColor} p={1} _hover={{ bg: colorMode === 'dark' ? 'gray.600' : 'gray.50' }} cursor="pointer" onClick={() => navigate(`${userCheckPoint.userRoute()}/shipment/saved/${item.shipmentId}`)} fontSize="sm">
                                        <Text w="100px" color="blue.400" textDecoration="underline">{item.shipmentId}</Text>
                                        <Text w="100px">{item.courier}</Text>
                                        <Text flex={1}>{item.receiverDetail.name}, {item.receiverDetail.countrycode}</Text>
                                        <Text w="100px" textAlign="right">{item.weightData.boxTotalWeight.toFixed(2)} kg</Text>
                                        <Text w="80px" textAlign="right">{item.totalBoxQty}</Text>
                                        <Text w="120px" textAlign="right">{item.totalAmount.toLocaleString()}</Text>
                                    </Flex>
                                ))}
                            </Box>
                        </Box>
                    )}

                    <SimpleGrid columns={[1, 1, 2]} spacing={spacing} mt={6}>
                        <ShipmentDataDisplayComponent 
                            colorMode={colorMode}
                            spacing={spacing}
                            bdColor={bdColor}
                            bgColor={subBgColor}
                            shipCode={dsm.shipCode}
                            courier={dsm.courier}
                            customerType={dsm.customerType}
                            agentRefNo={dsm.agentRefNo}
                            agentDetail={dsm.agentDetail}
                            saleDetail={dsm.saleDetail}
                            tracking={dsm.tracking}
                            shipmentTimeline={dsm.shipmentTimeline}
                            dhlStatus={dsm.dhlStatus || ''}
                            incoterm={dsm.incoterm || 'DAP'}
                        />

                        <ShipmentImageComponent 
                            bdColor={bdColor}
                            spacing={'0px'}
                            imageList={dsm.imageList}
                            colorMode={colorMode}
                            forDisplay={true}
                        />

                        <PaymentComponent 
                            colorMode={colorMode}
                            spacing={spacing}
                            bdColor={bdColor}
                            bgColor={subBgColor}
                            paymentList={paymentList}
                            setPaymentList={setPaymentList}
                            payment={dsm.payment}
                            totalAmount={dsm.totalAmount}
                            costData={dsm.costData}
                            charges={dsm.charges}
                            courier={dsm.courier}
                            currency={dsm.currency}
                            id={id}
                            shipmentId={dsm.shipmentId}
                            agentId={dsm.agentDetail.agentId}
                            agentDetail={dsm.agentDetail}
                            pendingPayment={dsm.pendingPayment}
                            shipmentItemList={dsm.shipmentItemList}
                            dhlBillingData={dsm.dhlBillingData || null}
                            incoterm={dsm.incoterm}
                            dutyAndFees={dsm.dutyAndFees}
                            //dutyGrandTotal={dsm?.dutyAndFees?.grandTotal || 0}
                            receiverCountryCode={dsm.receiverAddressDetail?.countrycode}
                        />

                        
  
                        <DocumentsComponent
                            spacing={spacing} 
                            colorMode={colorMode} 
                            bdColor={bdColor}
                            shipmentId={dsm.shipmentId}
                            shipperName={dsm.shipperName}
                            contactName={dsm.contactName}
                            agentDetail={dsm.agentDetail}
                            saleDetail={dsm.saleDetail}
                            receiverAddressDetail={dsm.receiverAddressDetail}
                            shipperAddressDetail={dsm.shipperAddressDetail}
                            shipmentTimeline={dsm.shipmentTimeline}
                            boxes={dsm.boxes}
                            courier={dsm.courier}
                            currency={dsm.currency}
                            shipmentItemList={dsm.shipmentItemList}
                            isVplus={dsm.charges.some(x => x.name === 'Fish Product')}
                            isVplusBKK={dsm.charges.some(x => x.name === 'Fish Product BKK')}
                            isVplusSXD={dsm.charges.some(x => x.name === 'Fish Product SXD')}
                            totalAmount={dsm.totalAmount}
                            charges={dsm.charges}
                            costData={dsm.costData}
                            documents={dsm.documents}
                            tracking={dsm.tracking}
                            attachFileList={dsm.attachFileList}
                            noDhlApi={dsm.noDhlApi}
                            setHelmet={(title) => setUiState(prev => ({ ...prev, helmet: title }))}
                            notes={dsm.notes}
                            reasonOfExport={dsm?.reasonOfExport || 'Personal, Not for Resale'}
                            dutyAndTaxAcct={dsm?.dutyAndTaxAcct || 'Receiver Will Pay'}
                            incoterm={dsm.incoterm || 'DAP'}
                        />

                        <TimelineComponent 
                            spacing={spacing}
                            bdColor={bdColor}
                            bgColor={subBgColor}
                            shipmentTimeline={dsm.shipmentTimeline}
                        />

                        <AddressDisplayComponent 
                            spacing={spacing}
                            bdColor={bdColor}
                            bgColor={subBgColor}
                            receiverAddressDetail={dsm.receiverAddressDetail}
                            shipperAddressDetail={dsm.shipperAddressDetail}
                            shipperName={dsm.shipperName}
                            contactName={dsm.contactName}
                            dhlAccount={dsm.dhlAccount}
                            courier={dsm.courier}
                            shipperVat={dsm.shipperVat}
                            receiverVat={dsm.receiverVat}
                        />

                        <SMDataDisplayComponent 
                            spacing={spacing}
                            bdColor={bdColor}
                            smColor={smColor}
                            bgColor={subBgColor}
                            agentDetail={dsm.agentDetail}
                            saleDetail={dsm.saleDetail}
                            boxes={dsm.boxes}
                            shipmentItemList={dsm.shipmentItemList}
                            packageType={dsm.packageType}
                        />

                        {userCheckPoint.onlyStaff() && (
                            <ReturnedAndNoteComponent 
                                spacing={spacing}
                                bdColor={bdColor}
                                bgColor={subBgColor}
                                smColor={smColor}
                                returnedData={dsm.returnedData}
                                notes={dsm.notes}
                                colorMode={colorMode}
                                shipmentId={dsm.shipmentId}
                            />
                        )}

                        {userCheckPoint.onlyStaff() && dsm?.courier === 'DHL' && dsm.receiverAddressDetail?.countrycode === 'US' &&
                            <DutyAndFeesComponent
                                dutyAndFees={dsm.dutyAndFees}
                                shipmentItemList={dsm.shipmentItemList}
                                colorMode={colorMode}
                                spacing={spacing}
                                bdColor={bdColor}
                                bgColor={subBgColor}
                            />
                        }
                    </SimpleGrid>     

                    {/* Ship Modal */}
                    <ShipModal 
                        isOpen={viewShip}
                        onClose={closeShip}
                        dsm={dsm}
                        shipmentData={shipmentData}
                        handleInputChange={handleInputChange}
                        handleToggle={handleToggle}
                        bdColor={bdColor}
                        bgShip={bgShip}
                        bgColor={bgColor}
                        checkDataLoading={checkDataLoading}
                        checkDataError={checkDataError}
                        checkDataMessage={checkDataMessage}
                        checkDataSuccess={checkDataSuccess}
                        checkDataData={checkDataData}
                        shipError={shipError}
                        shipMessage={shipMessage}
                        moreFileList={moreFileList}
                        setMoreFileList={setMoreFileList}
                        files={files}
                        progress={progress}
                        copyToClipboard={copyToClipboard}
                        shipSuccess={shipSuccess}
                        shipLoading={shipLoading}
                        dhlInvoiceRef={dhlInvoiceRef}
                        canadaPoaRef={canadaPoaRef}
                        receiverAddressDetail={dsm.receiverAddressDetail}
                        notes={dsm.notes}
                        attachFileList={dsm.attachFileList}
                        handleShipDHL={handleShipDHL}
                        handleShipTHP={handleShipTHP}
                        handleShipDMS={handleShipDMS}
                        courier={dsm.courier}
                        noDhlApi={shipmentData.noDhlApi}
                        filesReady={files.ready}
                    />
                </Box>
            )}
        </Box>
    )
}

// Extracted Modal Component for better readability
const ShipModal = ({
    isOpen,
    onClose,
    dsm,
    shipmentData,
    handleInputChange,
    handleToggle,
    bdColor,
    bgShip,
    bgColor,
    checkDataLoading,
    checkDataError,
    checkDataMessage,
    checkDataSuccess,
    checkDataData,
    shipError,
    shipMessage,
    moreFileList,
    setMoreFileList,
    files,
    progress,
    copyToClipboard,
    shipSuccess,
    shipLoading,
    dhlInvoiceRef,
    canadaPoaRef,
    receiverAddressDetail,
    notes,
    attachFileList,
    handleShipDHL,
    handleShipTHP,
    handleShipDMS,
    courier,
    noDhlApi,
    filesReady
}) => {
    return (
        <Modal 
            isOpen={isOpen} 
            size='full'
            closeOnOverlayClick={false}
            onClose={onClose}
        >
            <ModalOverlay />
            <ModalContent> 
                <ModalHeader px={2} lineHeight={'20px'}>
                    SHIP {courier ?? ''}
                </ModalHeader>
                <ModalCloseButton />
                <ModalBody m={0} p={2} display={'flex'} justifyContent={'center'}>
                    <Box display={'flex'} flexDir={'column'} gap={2} justifyContent={'center'} maxW={{base:'full', sm: 'full', md: '8.3in'}}>
                        <Stack>
                            <Flex gap={3} flexDir={{base:'column', sm:'column', md: 'row'}}>
                                <Flex flex={1} alignItems={'center'}>
                                    <Text w={'130px'} lineHeight={'2rem'} bg={bgShip} ps={{base:1, sm:1, md:2}} fontSize={'sm'}>DATE</Text>
                                    <Input
                                        flex={1}
                                        size='sm'
                                        id='ship-date'
                                        borderRadius={0}
                                        type='date'
                                        value={shipmentData.shipDate}
                                        onChange={({target}) => handleInputChange('shipDate', target.value)}
                                    />
                                </Flex>

                                <Flex flex={1} alignItems={'center'}>
                                    <Text w={'130px'} lineHeight={'2rem'} bg={bgShip} ps={{base:1, sm:1, md:2}} fontSize={'sm'}>DESCRIPTION</Text>
                                    <Input
                                        flex={1}
                                        size='sm'
                                        id='ship-shipment-description'
                                        borderRadius={0}
                                        type='text'
                                        value={shipmentData.shipmentDescription}
                                        onChange={({target}) => handleInputChange('shipmentDescription', target.value)}
                                    />
                                </Flex>
                            </Flex>

                            <Flex gap={3} flexDir={{base:'column', sm:'column', md: 'row'}}>
                                <Flex flex={1} alignItems={'center'}>
                                    <Text w={'130px'} lineHeight={'2rem'} bg={bgShip} ps={{base:1, sm:1, md:2}} fontSize={'sm'}>SHIPPER VAT</Text>
                                    <Input
                                        flex={1}
                                        size='sm'
                                        id='ship-shipper-vat'
                                        borderRadius={0}
                                        type='text'
                                        value={shipmentData.shipperVat}
                                        onChange={({target}) => handleInputChange('shipperVat', target.value)}
                                    />
                                </Flex>

                                <Flex flex={1} alignItems={'center'}>
                                    <Text w={'130px'} lineHeight={'2rem'} bg={bgShip} ps={{base:1, sm:1, md:2}} fontSize={'sm'}>RECEIVER VAT</Text>
                                    <Input
                                        flex={1}
                                        size='sm'
                                        id='ship-receiver-vat'
                                        borderRadius={0}
                                        type='text'
                                        value={shipmentData.receiverVat}
                                        onChange={({target}) => handleInputChange('receiverVat', target.value)}
                                    />
                                </Flex>
                            </Flex>

                            <Flex gap={3} flexDir={{base:'column', sm:'column', md: 'row'}}>
                                <Flex flex={1} alignItems={'center'}>
                                    <Text w={'130px'} lineHeight={'2rem'} bg={bgShip} ps={{base:1, sm:1, md:2}} fontSize={'11px'}>REASON OF EXPORT</Text>
                                    <Input
                                        flex={1}
                                        size='sm'
                                        id='ship-reason-of-export'
                                        borderRadius={0}
                                        type='text'
                                        value={shipmentData.reasonOfExport}
                                        onChange={({target}) => handleInputChange('reasonOfExport', target.value)}
                                    />
                                </Flex>

                                <Flex flex={1} alignItems={'center'}>
                                    <Text w={'130px'} lineHeight={'2rem'} bg={bgShip} ps={{base:1, sm:1, md:2}} fontSize={'sm'}>DUTY/TAX ACCT</Text>
                                    <Input
                                        flex={1}
                                        size='sm'
                                        id='ship-duty-tax-acct'
                                        borderRadius={0}
                                        type='text'
                                        value={shipmentData.dutyAndTaxAcct}
                                        onChange={({target}) => handleInputChange('dutyAndTaxAcct', target.value)}
                                    />
                                </Flex>
                            </Flex>

                            <Flex border='1px' borderColor={bdColor}>
                                <Text w={'130px'} lineHeight={'2rem'} bg={bgShip} ps={{base:1, sm:1, md:2}} fontSize={'sm'}>ATTACH FILE LIST</Text>
                                <Box flex={1} px={2} fontSize={'sm'}>
                                    {attachFileList.map(atf => (
                                        <Box key={atf} display={'flex'} lineHeight={'2rem'} alignItems={'center'}>
                                            <Box w='20px'><FaCaretRight /></Box>
                                            <Box>{atf}</Box>
                                        </Box>
                                    ))}
                                </Box>
                            </Flex>

                            <Flex gap={3} flexDir={{base:'column', sm:'column', md: 'row'}}>
                                <Flex flex={1} alignItems={'center'} border='1px' borderColor={bdColor}>
                                    <Text flex={1} lineHeight={'2.5rem'} ps={2} fontSize={'sm'}>TEST SHIP</Text>
                                    <Spacer />
                                    <Switch
                                        ms='auto'
                                        w='40px'
                                        id='ship-test'
                                        isChecked={shipmentData.testShip}
                                        onChange={() => handleToggle('testShip')}
                                    />
                                </Flex>

                                <Flex flex={1} alignItems={'center'} border='1px' borderColor={bdColor}>
                                    <Text flex={1} lineHeight={'2.5rem'} ps={2} fontSize={'sm'}>NO DHL API</Text>
                                    <Spacer />
                                    <Switch
                                        ms='auto'
                                        w='40px'
                                        id='ship-use-dil-api'
                                        isChecked={shipmentData.noDhlApi}
                                        onChange={() => handleToggle('noDhlApi')}
                                    />
                                </Flex>
                            </Flex>

                            <MoreFileListComponent 
                                bdColor={bdColor}
                                moreFileList={moreFileList}
                                setMoreFileList={setMoreFileList}
                            />

                            {checkDataError && <MyAlert message={checkDataMessage} title='Remote Area Checking Error' />}
                            <Box border='1px' borderColor={bdColor}>
                                <Flex alignItems={'center'} borderBottom={'1px'} borderColor={bdColor}>
                                    <Text flex={1} lineHeight={'2.5rem'} ps={2} fontSize={'sm'}>SHIPMENT DATA CHECK</Text>
                                    <Spacer />
                                    {checkDataLoading && 
                                        <Box display={'flex'} alignItems={'center'} gap={3}>
                                            <Spinner size='sm' />
                                            <Text>Checking...</Text>
                                        </Box>
                                    }
                                </Flex>
                                {checkDataSuccess && checkDataData && (
                                    <Box p={2}>
                                        {checkDataData.warningList.length === 0 ? (
                                            <Alert status='success'>No warning found.</Alert>
                                        ) : (
                                            checkDataData.warningList.map((wl) => (
                                                <Box key={wl} display={'flex'} color='pink.500'>
                                                    <Box textAlign={'center'} py={1}><FaCaretRight /></Box>
                                                    <Box>{wl}</Box>
                                                </Box>
                                            ))
                                        )}
                                    </Box>
                                )}
                            </Box>
                            
                            {shipError && <MyAlert message={shipMessage} />}
                        </Stack>

                        <Box display={'flex'} gap='4' alignItems="center">
                            <Box flex={1}>
                                {receiverAddressDetail?.address && `${receiverAddressDetail.address} `}
                                {receiverAddressDetail?.address2 && `${receiverAddressDetail.address2} `}
                                {receiverAddressDetail?.city && `${receiverAddressDetail.city} `}
                                {receiverAddressDetail?.stateProvince && `${receiverAddressDetail.stateProvince} `}
                                {receiverAddressDetail?.district && `${receiverAddressDetail.district} `}
                                {receiverAddressDetail?.postalcode && `${receiverAddressDetail.postalcode} `}
                                {receiverAddressDetail?.countrycode && `${receiverAddressDetail.countrycode}`}
                            </Box>
                            <Button
                                size='xs'
                                variant={'solid'}
                                leftIcon={<FaCopy />}
                                onClick={() => {
                                    const address = [
                                        receiverAddressDetail?.address,
                                        receiverAddressDetail?.address2,
                                        receiverAddressDetail?.city,
                                        receiverAddressDetail?.stateProvince,
                                        receiverAddressDetail?.district,
                                        receiverAddressDetail?.postalcode,
                                        receiverAddressDetail?.countrycode
                                    ].filter(Boolean).join(' ')
                                    copyToClipboard(address)
                                }}
                            >
                                Copy
                            </Button>
                        </Box>

                        <Box>                                                    
                            {notes.length > 0 && notes.map(nl => (
                                <Box key={nl.id} mb={2} px={2} py={1} bg={'red.200'} color='black'>
                                    <Box display={'flex'} alignItems={'end'}>
                                        <Text color={'blue.400'} me={1} fontWeight={'semibold'} lineHeight={'18px'}>{nl.user} </Text>
                                        <Text fontSize={'10px'} opacity={'0.7'}>{nl.date}</Text>
                                    </Box>
                                    <Text as={'i'} opacity={'0.7'}>{nl.content}</Text>
                                </Box>
                            ))}                                    
                        </Box>

                        <Box>
                            {files.processing && (
                                // className='blinking' bg='red.700' color='white'
                                <Flex   px='2' py='1' rounded='sm' alignItems={'center'} gap='3'>
                                    <Spinner size={'sm'} />
                                    <Box>Processing invoice</Box>
                                    <Progress value={progress} size='xs' colorScheme='green' flex={1} />
                                </Flex>
                            )}
                            <Flex gap='5' p='2' alignItems={'center'}>
                                {files.invFile && (
                                    <Box>
                                        <Badge variant='solid' colorScheme='green'>
                                            Invoice Ready
                                        </Badge>
                                        <Image src={files.invFile} alt='invoice file' w='100px' objectFit={'contain'} />
                                    </Box>
                                )}
                                {files.poaFile && (
                                    <Box>
                                        <Badge variant='solid' colorScheme='green'>
                                            POA Ready
                                        </Badge>
                                        <Image src={files.poaFile} alt='poa file' w='100px' objectFit={'contain'} />
                                    </Box>
                                )}
                            </Flex>
                        </Box>

                        <Divider />

                        <Box display='flex' justifyContent={'end'}>
                            {shipSuccess ? (
                                <Button 
                                    variant='outline'
                                    isLoading={checkDataLoading || shipLoading}
                                    borderRadius={2}
                                    size='sm'
                                    colorScheme='green'
                                    onClick={onClose}
                                >
                                    Close
                                </Button>
                            ) : (
                                <>
                                    <Button 
                                        colorScheme='blue' 
                                        isLoading={shipLoading}
                                        variant={'outline'}
                                        size='sm'
                                        borderRadius={2}
                                        mr={3} 
                                        onClick={onClose}
                                    >
                                        Cancel
                                    </Button>
                                    
                                    <Button 
                                        disabled={files.processing || (courier === 'DHL' && !noDhlApi && !filesReady)}
                                        variant='outline'
                                        isLoading={checkDataLoading || shipLoading}
                                        borderRadius={2}
                                        size='sm'
                                        colorScheme='green'
                                        onClick={() => {
                                            if (courier === 'DHL') {
                                                handleShipDHL()                                                    
                                            } else if (['AIR','SURFACE','EMS'].includes(courier)) {
                                                handleShipTHP()
                                            } else {
                                                handleShipDMS()
                                            }
                                        }}
                                    >
                                        Confirm
                                    </Button>
                                </>
                            )}
                        </Box>

                        <Divider />
                        
                        {!shipSuccess && (
                            <>
                                <Box border='1px' borderColor={bdColor}>                                       
                                    <Box bg={bgColor} w='8.1in' ps={2}>INVOICE</Box>
                                    <Box ref={dhlInvoiceRef} draggable={true}>
                                        <DHlInvoiceComponent
                                            shipmentId={dsm.shipmentId}
                                            shipperName={dsm.shipperName}
                                            contactName={dsm.contactName}
                                            incoterm={dsm.incoterm}
                                            shipperAddressDetail={dsm.shipperAddressDetail}
                                            receiverAddressDetail={dsm.receiverAddressDetail}
                                            boxes={dsm.boxes}
                                            shipmentItemList={dsm.shipmentItemList}
                                            currency={dsm.currency}
                                            agentDetail={dsm.agentDetail}
                                            isVplus={dsm.charges.some(x => x.name === 'Fish Product')}
                                            isVplusBKK={dsm.charges.some(x => x.name === 'Fish Product BKK')}
                                            isVplusSXD={dsm.charges.some(x => x.name === 'Fish Product SXD')}
                                            tracking={dsm.tracking}
                                            reasonOfExport={shipmentData.reasonOfExport || 'Personal, Not for Resale'}
                                            dutyAndTaxAcct={shipmentData.dutyAndTaxAcct || 'Receiver Will Pay'}
                                        />
                                    </Box>
                                </Box>

                                {receiverAddressDetail?.countrycode === 'CA' && (
                                    <Box border='1px' borderColor={bdColor}>
                                        <Box bg={bgColor} ps={2}>POA FILE</Box>
                                        <Box ref={canadaPoaRef}>
                                            <POAFileComponent
                                                company={" SIAM MAX LOGISTIC CO.,LTD "}
                                                address={" 531/2 INTARAKEEREE RD,TAK,THAILAND "}
                                                receiverAddressDetail={receiverAddressDetail}
                                            />
                                        </Box>
                                    </Box>
                                )}
                            </>
                        )}
                    </Box>
                </ModalBody>
            </ModalContent>
        </Modal>
    )
}

export default ShipmentSavedDetailScreen