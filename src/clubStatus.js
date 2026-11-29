export const defaultClubStatus=id=>({ul:'해체',tva:'해체',nxt:'휴단'})[id]||'활동 중';
export const clubStatus=(id,content)=>content.clubStatuses?.[id]?.status||defaultClubStatus(id);
export const clubEndSeason=(id,content)=>content.clubStatuses?.[id]?.endSeason||'';
