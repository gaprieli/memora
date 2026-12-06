import { AccessibleTextInput } from '../../components/AccessibleTextInput';
import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Alert, Image, Modal, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance  } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useFocusEffect, useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { ConfirmationModal, EmptyScrapbook, JournalHeader, LoadingScrapbook, MemoryCover, PaperCard, PostageStamp, PrimaryButton, ScrapbookScreen, SecondaryButton, StarRating, TravelStamp } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { getMemory, removeMemory, reportMemory } from '../../services/memoryService';
import { colors, spacing } from '../../theme/palette';
import type { Comment, Memory } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { formatCurrency, formatDate } from '../../utils/format';
import { createComment, subscribeCommentLikes, subscribeComments, subscribeLikes, toggleCommentLike, toggleLike } from '../../services/socialService';

type MemoryRoute = RouteProp<{ MemoryDetails: { memoryId: string } }, 'MemoryDetails'>;

function CommentRow({ comment, photoUrl, viewerId, reply, openProfile, nested = false }: { comment: Comment; photoUrl?: string; viewerId?: string; reply: (comment: Comment) => void; openProfile: (userId: string) => void; nested?: boolean }) {
  const [likes, setLikes] = useState(0); const [liked, setLiked] = useState(false);
  useEffect(() => subscribeCommentLikes(comment.id, viewerId, (count, value) => { setLikes(count); setLiked(value); }), [comment.id, viewerId]);
  const changeLike = () => {
    if (!viewerId) return;
    toggleCommentLike(comment.id, viewerId, liked).catch(() => undefined);
  };
  return <View style={[styles.comment, nested && styles.replyComment]}><Image source={(photoUrl ?? comment.authorPhotoUrl) ? { uri: photoUrl ?? comment.authorPhotoUrl } : require('../../../assets/icon.png')} style={styles.commentAvatar} /><View style={styles.commentContent}><Pressable onPress={() => openProfile(comment.authorId)} hitSlop={8}><Text style={styles.commentUsername}>@{comment.authorUsername}</Text></Pressable><Text style={styles.commentText}>{comment.text}</Text><View style={styles.commentActions}><Pressable onPress={changeLike}><Text style={[styles.commentAction, liked && styles.commentLiked]}>{liked ? '♥' : '♡'} {likes || ''}</Text></Pressable><Pressable onPress={() => reply(comment)}><Text style={styles.commentAction}>Responder</Text></Pressable></View></View></View>;
}

export function MemoryDetailsScreen() {
  const { params } = useRoute<MemoryRoute>(); const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { account } = useAuth(); const [memory, setMemory] = useState<Memory | null>(null);
  const { profiles } = usePublicProfiles();
  const [loading, setLoading] = useState(true); const [confirmDelete, setConfirmDelete] = useState(false);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const photoViewer = useRef<ScrollViewInstance>(null);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [comments, setComments] = useState<Comment[]>([]); const [commentText, setCommentText] = useState(''); const [commenting, setCommenting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
  const [reporting, setReporting] = useState(false);
  const [likeCount, setLikeCount] = useState(0); const [liked, setLiked] = useState(false); const [liking, setLiking] = useState(false);
  const likeScale = useSharedValue(1); const reducedMotion = useReducedMotion();
  const likeIconAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: reducedMotion ? 1 : likeScale.value }] }));
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setMemory(null);
    getMemory(params.memoryId).then((nextMemory) => {
      if (active) setMemory(nextMemory);
    }).catch((error) => {
      if (active) Alert.alert('Não foi possível carregar', friendlyFirebaseError(error));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [params.memoryId]));
  useEffect(() => { if (photoIndex !== null) photoViewer.current?.scrollTo({ x: photoIndex * screenWidth, animated: false }); }, [photoIndex, screenWidth]);
  useEffect(() => subscribeComments(params.memoryId, setComments, () => undefined), [params.memoryId]);
  useEffect(() => subscribeLikes(params.memoryId, account?.uid, (count, isLiked) => { setLikeCount(count); setLiked(isLiked); }, () => undefined), [params.memoryId, account?.uid]);
  if (loading) return <ScrapbookScreen><LoadingScrapbook /></ScrapbookScreen>;
  if (!memory) return <ScrapbookScreen><EmptyScrapbook title="Memória não encontrada" message="Esta página não está mais no álbum." /></ScrapbookScreen>;
  const isOwner = account?.uid === memory.userId;
  const deleteItem = async () => {
    try { await removeMemory(memory.id); setConfirmDelete(false); navigation.goBack(); }
    catch (error) { Alert.alert('Não foi possível excluir', friendlyFirebaseError(error)); }
  };
  const sendComment = async () => { if (!account || !commentText.trim() || commenting) return; setCommenting(true); try { await createComment(memory, account, commentText, replyingTo?.id ?? null); setCommentText(''); setReplyingTo(null); } catch (error) { Alert.alert('Comentário', friendlyFirebaseError(error)); } finally { setCommenting(false); } };
  const sendReport = async () => { if (!account || reporting) return; setReporting(true); try { await reportMemory(memory.id, account.uid, 'Conteúdo inadequado'); Alert.alert('Denúncia recebida', 'Sua denúncia foi registrada.'); } catch (error) { Alert.alert('Denúncia', friendlyFirebaseError(error)); } finally { setReporting(false); } };
  const changeLike = async () => {
    if (!account || liking) return;
    setLiking(true);
    try {
      await toggleLike(memory, account, liked);
      if (!reducedMotion) likeScale.value = withSequence(
        withTiming(1.16, { duration: 100 }),
        withTiming(1, { duration: 160 }),
      );
    } catch (error) { Alert.alert('Curtida', friendlyFirebaseError(error)); }
    finally { setLiking(false); }
  };
  const authorPhotoUrl = profiles.find((profile) => profile.uid === memory.userId)?.photoUrl ?? memory.authorPhotoUrl;
  const openPlace = memory.placeId.startsWith('manual-') ? undefined : () => navigation.navigate('PlaceDetails', { placeId: memory.placeId });
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow={formatDate(memory.travelDate)} title={memory.title} subtitle={memory.placeName} onSubtitlePress={openPlace} />
      <PaperCard style={styles.memoryBlock}>
      <Pressable onPress={() => navigation.navigate('PublicProfile', { userId: memory.userId })} style={styles.author}><Image source={authorPhotoUrl ? { uri: authorPhotoUrl } : require('../../../assets/icon.png')} style={styles.avatar} /><Text style={styles.authorUsername}>@{memory.authorUsername || memory.authorName}</Text></Pressable>
      <View style={styles.coverPreview}><MemoryCover memory={memory} /></View>
      <View style={styles.badges}><PostageStamp label={memory.mood || 'Memória'} /><TravelStamp label={memory.weather || 'Clima não informado'} /></View>
      <StarRating value={memory.rating} readonly />
      <Pressable onPress={changeLike} disabled={liking} style={[styles.likeButton, liked && styles.likeButtonActive]} accessibilityRole="button" accessibilityLabel={liked ? 'Descurtir memória' : 'Curtir memória'}><Animated.View style={[styles.likeIconWrap, likeIconAnimatedStyle]}><Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" fill={liked ? colors.wine : 'transparent'} stroke={colors.wine} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg></Animated.View><Text style={[styles.likeText, liked && styles.likeTextActive]}>{liked ? 'Curtido' : 'Curtir'} · {likeCount}</Text></Pressable>
      {memory.photoUrls.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>{memory.photoUrls.map((url, index) => <Pressable key={`${url}-${index}`} onPress={() => setPhotoIndex(index)} accessibilityRole="button" accessibilityLabel={`Ampliar foto ${index + 1} de ${memory.photoUrls.length}`}><Image source={{ uri: url }} style={styles.photo} /></Pressable>)}</ScrollView> : null}
      <View style={styles.contentSection}><Text style={styles.sectionTitle}>O que aconteceu</Text><Text style={styles.story}>{memory.story}</Text></View>
      <View style={styles.contentSection}><Text style={styles.sectionTitle}>Detalhes do dia</Text>
        <Text style={styles.detail}>Gastos aproximados: {formatCurrency(memory.estimatedCost)}</Text>
      </View>
      {memory.learnings ? <View style={styles.contentSection}><Text style={styles.sectionTitle}>O que ficou comigo</Text><Text style={styles.story}>{memory.learnings}</Text></View> : null}
      </PaperCard>
      <View style={styles.commentsSection}><Text style={styles.commentsTitle}>Comentários · {comments.length}</Text>{replyingTo ? <View style={styles.replyingBanner}><Text style={styles.replyingText}>Respondendo a @{replyingTo.authorUsername}</Text><Pressable onPress={() => setReplyingTo(null)}><Text style={styles.cancelReply}>Cancelar</Text></Pressable></View> : null}<View style={styles.commentForm}>{account ? <Image source={account.photoUrl ? { uri: account.photoUrl } : require('../../../assets/icon.png')} style={styles.commentAvatar} /> : null}<View style={styles.commentComposer}><AccessibleTextInput value={commentText} onChangeText={setCommentText} placeholder={replyingTo ? `Responder a @${replyingTo.authorUsername}...` : 'Escreva um comentário...'} placeholderTextColor={colors.inkSoft} multiline style={styles.commentInput} /><Pressable onPress={sendComment} disabled={!commentText.trim() || commenting} style={[styles.sendButton, (!commentText.trim() || commenting) && styles.sendDisabled]}><Text style={styles.sendText}>{commenting ? '...' : 'Enviar'}</Text></Pressable></View></View>{comments.filter((item) => !item.parentCommentId).map((comment) => <View key={comment.id}><CommentRow comment={comment} photoUrl={profiles.find((profile) => profile.uid === comment.authorId)?.photoUrl} viewerId={account?.uid} reply={setReplyingTo} openProfile={(userId) => navigation.navigate('PublicProfile', { userId })} />{comments.filter((item) => item.parentCommentId === comment.id).map((reply) => <CommentRow key={reply.id} comment={reply} photoUrl={profiles.find((profile) => profile.uid === reply.authorId)?.photoUrl} viewerId={account?.uid} reply={() => setReplyingTo(comment)} openProfile={(userId) => navigation.navigate('PublicProfile', { userId })} nested />)}</View>)}</View>
      {account && !isOwner && account.role === 'user' ? <SecondaryButton label={reporting ? 'Enviando...' : 'Denunciar publicação'} onPress={sendReport} disabled={reporting} /> : null}
      {isOwner ? <View style={styles.actions}><PrimaryButton label="Editar memória" onPress={() => navigation.navigate('EditMemory', { memoryId: memory.id })} /><SecondaryButton label="Excluir memória" onPress={() => setConfirmDelete(true)} /></View> : null}
      <ConfirmationModal visible={confirmDelete} title="Retirar esta memória do álbum?" message="A exclusão é permanente e não poderá ser desfeita." confirmLabel="Excluir" destructive onCancel={() => setConfirmDelete(false)} onConfirm={deleteItem} />
      <Modal visible={photoIndex !== null} transparent animationType="fade" onRequestClose={() => setPhotoIndex(null)} statusBarTranslucent>
        <View style={styles.photoViewer}>
          <Pressable onPress={() => setPhotoIndex(null)} style={styles.photoViewerClose} accessibilityRole="button" accessibilityLabel="Fechar fotos">
            <Text style={styles.photoViewerCloseText}>Fechar</Text>
          </Pressable>
          <View style={[styles.photoViewerCarousel, { height: screenHeight * 0.78 }]}>
            <ScrollView
              ref={photoViewer}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(event) => setPhotoIndex(Math.round(event.nativeEvent.contentOffset.x / screenWidth))}
            >
              {memory.photoUrls.map((url, index) => (
                <View key={`${url}-${index}`} style={{ width: screenWidth, height: screenHeight * 0.78, alignItems: 'center', justifyContent: 'center' }}>
                  <Image source={{ uri: url }} style={{ width: screenWidth, height: screenHeight * 0.78 }} resizeMode="contain" accessibilityLabel={`Foto ${index + 1}`} />
                </View>
              ))}
            </ScrollView>
            <Pressable
              onPress={() => setPhotoIndex((current) => current === null ? null : Math.max(0, current - 1))}
              disabled={photoIndex === 0}
              style={[styles.photoArrow, styles.photoArrowLeft, photoIndex === 0 && styles.photoArrowDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Foto anterior"
            >
              <Text style={styles.photoArrowText}>‹</Text>
            </Pressable>
            <Pressable
              onPress={() => setPhotoIndex((current) => current === null ? null : Math.min(memory.photoUrls.length - 1, current + 1))}
              disabled={photoIndex === memory.photoUrls.length - 1}
              style={[styles.photoArrow, styles.photoArrowRight, photoIndex === memory.photoUrls.length - 1 && styles.photoArrowDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Próxima foto"
            >
              <Text style={styles.photoArrowText}>›</Text>
            </Pressable>
          </View>
          <Text style={styles.photoCounter}>{photoIndex === null ? '' : `${photoIndex + 1} de ${memory.photoUrls.length}`}</Text>
        </View>
      </Modal>
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  memoryBlock: { gap: spacing.lg, padding: spacing.lg, borderRadius: 10, borderTopWidth: 8, borderTopColor: colors.purple },
  author: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#DDE5D5' },
  authorUsername: { color: colors.mossDark, fontWeight: '800' },
  coverPreview: { width: 152, alignSelf: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  photos: { gap: spacing.md },
  photo: { width: 270, height: 220, borderRadius: 16, backgroundColor: '#E5E9DF' },
  photoViewer: { flex: 1, backgroundColor: 'rgba(18, 19, 17, 0.96)', alignItems: 'center', justifyContent: 'center' },
  photoViewerClose: { position: 'absolute', top: 52, right: 18, zIndex: 2, minHeight: 42, justifyContent: 'center', paddingHorizontal: 14 },
  photoViewerCloseText: { color: colors.white, fontWeight: '700' },
  photoViewerCarousel: { width: '100%', justifyContent: 'center' },
  photoArrow: { position: 'absolute', top: '45%', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  photoArrowLeft: { left: 12 },
  photoArrowRight: { right: 12 },
  photoArrowDisabled: { opacity: 0.3 },
  photoArrowText: { color: colors.white, fontSize: 32, lineHeight: 36 },
  photoCounter: { color: colors.white, marginTop: 16, fontSize: 13, fontWeight: '700' },
  contentSection: { gap: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.line },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  story: { color: colors.ink, lineHeight: 24, fontSize: 15 },
  detail: { color: colors.inkSoft, lineHeight: 22 },
  actions: { gap: spacing.md },
  commentsSection: { backgroundColor: colors.paperLight, borderRadius: 12, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderLeftWidth: 5, borderColor: colors.mossDark },
  commentsTitle: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  replyingBanner: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#E8EDE3', borderRadius: 12, padding: 10 },
  replyingText: { color: colors.mossDark, fontWeight: '700' },
  cancelReply: { color: colors.wine, fontWeight: '800' },
  commentForm: { flexDirection: 'row', alignItems: 'flex-end', gap: 9, marginBottom: spacing.md },
  commentComposer: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', minHeight: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, paddingLeft: 15, paddingRight: 5, paddingVertical: 5 },
  commentInput: { flex: 1, maxHeight: 100, minHeight: 36, color: colors.ink, paddingVertical: 8 },
  sendButton: { height: 36, paddingHorizontal: 13, borderRadius: 12, backgroundColor: colors.mossDark, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: .4 },
  sendText: { color: colors.white, fontWeight: '800', fontSize: 12 },
  comment: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginBottom: 14 },
  replyComment: { marginLeft: 34 },
  commentAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#DDE5D5' },
  commentContent: { flex: 1, backgroundColor: colors.paper, borderRadius: 14, borderTopLeftRadius: 4, paddingHorizontal: 13, paddingVertical: 10 },
  commentUsername: { color: colors.mossDark, fontWeight: '800', fontSize: 12 },
  commentText: { color: colors.ink, marginTop: 3, lineHeight: 19 },
  commentActions: { flexDirection: 'row', gap: 18, marginTop: 8 },
  commentAction: { color: colors.inkSoft, fontSize: 12, fontWeight: '700' },
  commentLiked: { color: colors.wine },
  likeButton: { minHeight: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 15, borderRadius: 14, borderWidth: 1, borderColor: '#D9E1D2', backgroundColor: colors.white },
  likeButtonActive: { backgroundColor: '#FCE9E8', borderColor: '#E7B8B4' },
  likeIconWrap: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  likeText: { color: colors.mossDark, fontWeight: '800' },
  likeTextActive: { color: colors.wine },
});
